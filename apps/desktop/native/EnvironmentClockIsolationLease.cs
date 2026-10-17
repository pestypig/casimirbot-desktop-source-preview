using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Security.AccessControl;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;

namespace CasimirBot.Desktop.Native {
    // Trusted-native prerequisite only. The caller supplies an admitted private
    // root and reviewed hashes. This is not account admission or an effect log.
    public sealed class EnvironmentClockIsolationLease : IDisposable {
        private const string JournalName="clock-isolation.journal";
        private readonly string root,identity;
        private FileStream ownership;
        private FileStream runtimeRead,entryRead;
        private string nonce,phase;
        private SecurityIdentifier sid;
        private EnvironmentClockJob job;
        private bool disposed;
        public string ProfileName { get { return "CasimirBot.ClockLease."+nonce; } }
        public string ProfileSid { get { return sid==null?null:sid.Value; } }
        public string Phase { get { return phase; } }
        private string JobName { get { return "Local\\CasimirBot.ClockLease."+nonce; } }
        private string Runtime { get { return Path.Combine(root,"node.exe"); } }
        private string Entry { get { return Path.Combine(root,"clock.cjs"); } }

        [DllImport("userenv.dll",CharSet=CharSet.Unicode)]
        private static extern int CreateAppContainerProfile(string name,string display,string description,IntPtr capabilities,uint count,out IntPtr sid);
        [DllImport("userenv.dll",CharSet=CharSet.Unicode)] private static extern int DeleteAppContainerProfile(string name);
        [DllImport("userenv.dll",CharSet=CharSet.Unicode)] private static extern int DeriveAppContainerSidFromAppContainerName(string name,out IntPtr sid);
        [DllImport("advapi32.dll")] private static extern IntPtr FreeSid(IntPtr sid);
        [StructLayout(LayoutKind.Sequential)] private struct FileInformation {
            public uint Attributes;
            public System.Runtime.InteropServices.ComTypes.FILETIME Created,Accessed,Written;
            public uint Volume,SizeHigh,SizeLow,Links,IndexHigh,IndexLow;
        }
        [DllImport("kernel32.dll",SetLastError=true)]
        private static extern bool GetFileInformationByHandle(Microsoft.Win32.SafeHandles.SafeFileHandle handle,out FileInformation info);
        private static void SingleLink(FileStream file) {
            FileInformation info;
            if(!GetFileInformationByHandle(file.SafeFileHandle,out info)||info.Links!=1 || (info.Attributes&0x400)!=0)
                throw new InvalidOperationException("clock_lease_linked_file_denied");
        }

        private static string Hash(byte[] bytes) {
            using(var sha=SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-","").ToLowerInvariant();
        }
        private static string HashFile(Stream file) {
            using(var sha=SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(file)).Replace("-","").ToLowerInvariant();
        }
        private static void NoReparse(string path) {
            for(string cursor=Path.GetFullPath(path);cursor!=null;cursor=Path.GetDirectoryName(cursor))
                if((File.GetAttributes(cursor)&FileAttributes.ReparsePoint)!=0)
                    throw new InvalidOperationException("clock_lease_reparse_denied");
        }
        private EnvironmentClockIsolationLease(string admittedRoot) {
            root=Path.GetFullPath(admittedRoot).TrimEnd(Path.DirectorySeparatorChar);
            if(!Directory.Exists(root)||Path.GetDirectoryName(root)==null) throw new ArgumentException("clock_lease_root_invalid");
            NoReparse(root);
            using(var current=WindowsIdentity.GetCurrent())
                identity=Hash(Encoding.UTF8.GetBytes(root.ToUpperInvariant()+"\n"+current.User.Value));
            string lockPath=Path.Combine(root,"clock-isolation.lock");
            if(File.Exists(lockPath)) NoReparse(lockPath);
            try {
                ownership=new FileStream(lockPath,FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None);
                try { SingleLink(ownership); } catch { ownership.Dispose(); throw; }
            }
            catch(IOException) { throw new InvalidOperationException("clock_lease_already_owned"); }
        }
        private void ReadRecord() {
            string path=Path.Combine(root,JournalName);
            if(!File.Exists(path)) return;
            NoReparse(path);
            using(var file=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read)) {
                SingleLink(file);
                if(file.Length>512) throw new InvalidOperationException("clock_lease_journal_invalid");
                using(var reader=new StreamReader(file,new UTF8Encoding(false,true))) {
                    string[] fields=reader.ReadToEnd().Split('\n'); Guid parsed;
                    if(fields.Length!=5 || fields[0]!="clock-isolation-v1" || fields[1]!=identity ||
                        !Guid.TryParseExact(fields[2],"N",out parsed) || fields[2]!=parsed.ToString("N") ||
                        Array.IndexOf(new string[]{"intent","created","granted","running","cleaned","collision"},fields[3])<0 || fields[4]!="")
                        throw new InvalidOperationException("clock_lease_journal_invalid");
                    nonce=fields[2]; phase=fields[3];
                }
            }
        }
        private void WriteRecord(string next) {
            string target=Path.Combine(root,JournalName);
            if(File.Exists(target)) NoReparse(target);
            // Flush bytes before an atomic same-directory rename. This qualifies
            // process-crash recovery, not storage-device/power-loss durability.
            string pending=Path.Combine(root,"clock-isolation."+Guid.NewGuid().ToString("N")+".pending");
            byte[] bytes=Encoding.UTF8.GetBytes("clock-isolation-v1\n"+identity+"\n"+nonce+"\n"+next+"\n");
            using(var file=new FileStream(pending,FileMode.CreateNew,FileAccess.Write,FileShare.None,4096,FileOptions.WriteThrough)) {
                file.Write(bytes,0,bytes.Length); file.Flush(true);
            }
            if(File.Exists(target)) File.Replace(pending,target,null); else File.Move(pending,target);
            phase=next;
        }
        private void SetGrant(string path,bool remove) {
            if(!File.Exists(path)&&!Directory.Exists(path)) {
                if(remove) return;
                throw new InvalidOperationException("clock_lease_grant_target_missing");
            }
            NoReparse(path);
            var rule=new FileSystemAccessRule(sid,FileSystemRights.ReadAndExecute,AccessControlType.Allow);
            if(Directory.Exists(path)) {
                var acl=Directory.GetAccessControl(path);
                if(remove) acl.RemoveAccessRuleSpecific(rule); else acl.AddAccessRule(rule);
                Directory.SetAccessControl(path,acl);
            } else {
                var acl=File.GetAccessControl(path);
                if(remove) acl.RemoveAccessRuleSpecific(rule); else acl.AddAccessRule(rule);
                File.SetAccessControl(path,acl);
            }
        }
        private void DeriveSid() {
            IntPtr pointer=IntPtr.Zero;
            try {
                if(DeriveAppContainerSidFromAppContainerName(ProfileName,out pointer)!=0)
                    throw new InvalidOperationException("clock_lease_sid_failed");
                sid=new SecurityIdentifier(pointer);
            } finally { if(pointer!=IntPtr.Zero) FreeSid(pointer); }
        }
        private void RecoverRecord() {
            if(phase==null||phase=="cleaned") return;
            if(phase=="collision") throw new InvalidOperationException("clock_lease_collision_requires_review");
            EnvironmentClockJob.RecoverNamedJob(JobName);
            DeriveSid();
            // Fixed paths only: the journal cannot nominate a deletion/ACL path.
            foreach(string path in new string[]{Runtime,Entry,root}) SetGrant(path,true);
            if(DeleteAppContainerProfile(ProfileName)!=0) throw new InvalidOperationException("clock_lease_profile_cleanup_failed");
            WriteRecord("cleaned");
        }
        public static void Recover(string admittedRoot) {
            var lease=new EnvironmentClockIsolationLease(admittedRoot);
            try { lease.ReadRecord(); lease.RecoverRecord(); }
            finally { lease.ownership.Dispose(); lease.ownership=null; lease.disposed=true; }
        }
        public static EnvironmentClockIsolationLease Create(string admittedRoot,string runtimeHash,string entryHash) {
            var lease=new EnvironmentClockIsolationLease(admittedRoot);
            try {
                lease.ReadRecord(); lease.RecoverRecord();
                foreach(string path in new string[]{lease.Runtime,lease.Entry}) NoReparse(path);
                // Hash the large runtime through a bounded sequential buffer while
                // retaining the same non-writable handle for the entire lease.
                lease.runtimeRead=new FileStream(lease.Runtime,FileMode.Open,FileAccess.Read,FileShare.Read,65536,FileOptions.SequentialScan);
                lease.entryRead=new FileStream(lease.Entry,FileMode.Open,FileAccess.Read,FileShare.Read);
                SingleLink(lease.runtimeRead); SingleLink(lease.entryRead);
                if(HashFile(lease.runtimeRead)!=runtimeHash || HashFile(lease.entryRead)!=entryHash)
                    throw new InvalidOperationException("clock_lease_artifact_hash_mismatch");
                lease.nonce=Guid.NewGuid().ToString("N"); lease.WriteRecord("intent");
                IntPtr pointer=IntPtr.Zero;
                try {
                    int hr=CreateAppContainerProfile(lease.ProfileName,lease.ProfileName,"Private clock isolation lease",IntPtr.Zero,0,out pointer);
                    if(hr==unchecked((int)0x800700B7)) {
                        lease.WriteRecord("collision"); throw new InvalidOperationException("clock_lease_profile_collision");
                    }
                    if(hr!=0) throw new InvalidOperationException("clock_lease_profile_create_failed");
                    lease.sid=new SecurityIdentifier(pointer);
                } finally { if(pointer!=IntPtr.Zero) FreeSid(pointer); }
                lease.WriteRecord("created");
                foreach(string path in new string[]{lease.root,lease.Runtime,lease.Entry}) lease.SetGrant(path,false);
                lease.WriteRecord("granted");
                return lease;
            } catch {
                // Keep a failed/ambiguous journal for the next explicit recovery.
                // Never interpret an unvalidated record as cleanup authority.
                lease.ownership.Dispose(); lease.ownership=null; lease.disposed=true;
                if(lease.runtimeRead!=null) lease.runtimeRead.Dispose();
                if(lease.entryRead!=null) lease.entryRead.Dispose();
                throw;
            }
        }
        public EnvironmentClockJob StartSuspended() {
            if(disposed||job!=null||phase!="granted") throw new InvalidOperationException("clock_lease_state_invalid");
            try {
                job=EnvironmentClockJob.CreateIsolatedSuspendedNamed(Runtime,Entry,sid,JobName);
                WriteRecord("running"); return job;
            } catch(InvalidOperationException error) {
                if(error.Message=="clock_job_name_collision") WriteRecord("collision");
                throw;
            }
        }
        public void Dispose() {
            if(disposed) return;
            disposed=true;
            try {
                if(job!=null) { job.Dispose(); job=null; }
                RecoverRecord();
            } finally {
                if(runtimeRead!=null) runtimeRead.Dispose();
                if(entryRead!=null) entryRead.Dispose();
                if(ownership!=null) { ownership.Dispose(); ownership=null; }
            }
        }
    }
}
