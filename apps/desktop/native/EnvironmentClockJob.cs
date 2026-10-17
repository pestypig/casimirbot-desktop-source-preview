using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Diagnostics;

namespace CasimirBot.Desktop.Native
{
    // Native prerequisite only. CreateSuspended is the unconfined job/pipe
    // foundation; CreateIsolatedSuspended adds the fixed LPAC boundary. Neither
    // admits runtime execution: the future host must authenticate, verify files,
    // own profile/grant lifecycle and supply the reviewed runtime. No renderer API.
    public sealed class EnvironmentClockJob : IDisposable
    {
        public const long MemoryLimitBytes = 256L * 1024 * 1024;
        private IntPtr job, process, thread;
        private IntPtr inputPipe, outputPipe, errorPipe;
        private bool resumed, disposed;
        private string ioFailure;
        public uint ProcessId { get; private set; }

        [StructLayout(LayoutKind.Sequential)] private struct BasicLimits {
            public long ProcessTime, JobTime;
            public uint Flags;
            public UIntPtr MinWorkingSet, MaxWorkingSet;
            public uint ActiveProcesses;
            public UIntPtr Affinity;
            public uint Priority, Scheduling;
        }
        [StructLayout(LayoutKind.Sequential)] private struct IoCounters {
            public ulong ReadOperations, WriteOperations, OtherOperations, ReadBytes, WriteBytes, OtherBytes;
        }
        [StructLayout(LayoutKind.Sequential)] private struct BasicAccounting {
            public long UserTime,KernelTime,PeriodUserTime,PeriodKernelTime;
            public uint PageFaults,TotalProcesses,ActiveProcesses,TerminatedProcesses;
        }
        [StructLayout(LayoutKind.Sequential)] private struct ExtendedLimits {
            public BasicLimits Basic;
            public IoCounters Io;
            public UIntPtr ProcessMemory, JobMemory, PeakProcessMemory, PeakJobMemory;
        }
        [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] private struct StartupInfo {
            public uint Size;
            public IntPtr Reserved, Desktop, Title;
            public uint X, Y, Width, Height, XChars, YChars, Fill, Flags;
            public ushort Show, ReservedSize;
            public IntPtr ReservedBytes, Input, Output, Error;
        }
        [StructLayout(LayoutKind.Sequential)] private struct StartupInfoEx {
            public StartupInfo Startup;
            public IntPtr Attributes;
        }
        [StructLayout(LayoutKind.Sequential)] private struct ProcessInfo {
            public IntPtr Process, Thread;
            public uint ProcessId, ThreadId;
        }
        [StructLayout(LayoutKind.Sequential)] private struct SecurityAttributes {
            public uint Size;
            public IntPtr Descriptor;
            public int Inherit;
        }
        [StructLayout(LayoutKind.Sequential)] private struct SecurityCapabilities {
            public IntPtr AppContainerSid, Capabilities;
            public uint CapabilityCount, Reserved;
        }
        [StructLayout(LayoutKind.Sequential)] private struct SidAndAttributes {
            public IntPtr Sid;
            public uint Attributes;
        }
        [DllImport("kernel32.dll", SetLastError=true)]
        private static extern bool CreatePipe(out IntPtr read, out IntPtr write, ref SecurityAttributes attributes, uint size);
        [DllImport("kernel32.dll", SetLastError=true)]
        private static extern bool SetHandleInformation(IntPtr handle, uint mask, uint flags);
        [DllImport("kernel32.dll", SetLastError=true)]
        private static extern bool ReadFile(IntPtr handle, byte[] bytes, uint count, out uint read, IntPtr overlapped);
        [DllImport("kernel32.dll", SetLastError=true)]
        private static extern bool WriteFile(IntPtr handle, byte[] bytes, uint count, out uint written, IntPtr overlapped);
        [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
        private static extern IntPtr CreateJobObject(IntPtr security, string name);
        [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
        private static extern IntPtr OpenJobObject(uint access,bool inherit,string name);
        [DllImport("kernel32.dll",EntryPoint="QueryInformationJobObject",SetLastError=true)]
        private static extern bool QueryAccounting(IntPtr job,int kind,out BasicAccounting accounting,uint size,IntPtr returned);
        [DllImport("kernel32.dll", SetLastError=true)]
        private static extern bool SetInformationJobObject(IntPtr job, int kind, ref ExtendedLimits limits, uint size);
        [DllImport("kernel32.dll", SetLastError=true)]
        private static extern bool QueryInformationJobObject(IntPtr job, int kind, out ExtendedLimits limits, uint size, IntPtr returned);
        [DllImport("kernel32.dll", SetLastError=true)]
        private static extern bool InitializeProcThreadAttributeList(IntPtr list, int count, int flags, ref IntPtr size);
        [DllImport("kernel32.dll", SetLastError=true)]
        private static extern bool UpdateProcThreadAttribute(IntPtr list, uint flags, IntPtr key, IntPtr value, IntPtr size, IntPtr previous, IntPtr returned);
        [DllImport("kernel32.dll")] private static extern void DeleteProcThreadAttributeList(IntPtr list);
        [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
        private static extern bool CreateProcess(string executable, StringBuilder command, IntPtr processSecurity,
            IntPtr threadSecurity, bool inheritHandles, uint flags, IntPtr environment, string directory,
            ref StartupInfoEx startup, out ProcessInfo result);
        [DllImport("kernel32.dll", SetLastError=true)] private static extern uint ResumeThread(IntPtr thread);
        [DllImport("kernel32.dll", SetLastError=true)] private static extern bool TerminateJobObject(IntPtr job, uint code);
        [DllImport("kernel32.dll", SetLastError=true)] private static extern uint WaitForSingleObject(IntPtr handle, uint milliseconds);
        [DllImport("kernel32.dll", SetLastError=true)] private static extern bool GetExitCodeProcess(IntPtr process, out uint code);
        [DllImport("kernel32.dll")] private static extern bool CloseHandle(IntPtr handle);
        [DllImport("userenv.dll",CharSet=CharSet.Unicode)]
        private static extern int GetAppContainerFolderPath(string sid,out IntPtr path);
        [DllImport("kernelbase.dll",CharSet=CharSet.Unicode,SetLastError=true)]
        private static extern bool DeriveCapabilitySidsFromName(string name,out IntPtr groups,out uint groupCount,out IntPtr sids,out uint sidCount);
        [DllImport("kernel32.dll")] private static extern IntPtr LocalFree(IntPtr value);

        private EnvironmentClockJob() { }
        private static void Require(bool ok, string code) {
            if (!ok) throw new InvalidOperationException(code + ":" + Marshal.GetLastWin32Error());
        }
        private static string QuotePath(string value) {
            if (!Path.IsPathRooted(value) || value.IndexOfAny(new char[]{'"','\r','\n','\0'}) >= 0 ||
                value.EndsWith("\\") || !File.Exists(value)) throw new ArgumentException("clock_job_path_invalid");
            return "\"" + Path.GetFullPath(value) + "\"";
        }
        public static EnvironmentClockJob CreateSuspended(string runtime, string entry) {
            return CreateSuspendedCore(runtime,entry,null,null);
        }
        // Trusted native caller only. Profile ownership and exact file grants
        // must be established before this call. No fallback to ordinary access.
        public static EnvironmentClockJob CreateIsolatedSuspended(string runtime, string entry, SecurityIdentifier sid) {
            return CreateIsolatedSuspendedNamed(runtime,entry,sid,null);
        }
        internal static EnvironmentClockJob CreateIsolatedSuspendedNamed(string runtime,string entry,SecurityIdentifier sid,string jobName) {
            if(jobName!=null) ValidateJobName(jobName);
            if(sid==null || !sid.Value.StartsWith("S-1-15-2-",StringComparison.Ordinal) || sid.Value.Split('-').Length!=11)
                throw new ArgumentException("clock_job_container_sid_invalid");
            foreach(string path in new string[]{runtime,entry}) {
                QuotePath(path);
                for(string cursor=Path.GetFullPath(path);cursor!=null;cursor=Path.GetDirectoryName(cursor))
                    if((File.GetAttributes(cursor)&FileAttributes.ReparsePoint)!=0)
                        throw new ArgumentException("clock_job_reparse_path_denied");
            }
            return CreateSuspendedCore(runtime,entry,sid,jobName);
        }
        private static EnvironmentClockJob CreateSuspendedCore(string runtime, string entry, SecurityIdentifier sid,string jobName) {
            if (Environment.OSVersion.Platform != PlatformID.Win32NT || IntPtr.Size != 8)
                throw new PlatformNotSupportedException("clock_job_windows_x64_required");
            // The isolated host must have already rejected reparse paths.
            // Preserve the verified entry path so Node does not realpath/lstat
            // every ungranted ancestor back to the drive root.
            string command = QuotePath(runtime) + " --max-old-space-size=32 " +
                (sid==null?"":"--preserve-symlinks-main ") + QuotePath(entry);
            if (!String.Equals(Path.GetFileName(entry), "clock.cjs", StringComparison.OrdinalIgnoreCase))
                throw new ArgumentException("clock_job_entry_invalid");
            var owned = new EnvironmentClockJob();
            IntPtr list=IntPtr.Zero, jobList=IntPtr.Zero, environment=IntPtr.Zero, handleList=IntPtr.Zero;
            IntPtr childInput=IntPtr.Zero, childOutput=IntPtr.Zero, childError=IntPtr.Zero;
            IntPtr sidBytes=IntPtr.Zero, capabilities=IntPtr.Zero, packagePolicy=IntPtr.Zero;
            IntPtr registryGroups=IntPtr.Zero, registrySids=IntPtr.Zero, capabilityList=IntPtr.Zero;
            uint registryGroupCount=0,registrySidCount=0;
            bool initialized=false;
            try {
                owned.job = CreateJobObject(IntPtr.Zero, jobName); // Non-inheritable.
                int jobError=Marshal.GetLastWin32Error();
                Require(owned.job != IntPtr.Zero, "clock_job_create_failed");
                if(jobName!=null && jobError==183) throw new InvalidOperationException("clock_job_name_collision");
                var limits = new ExtendedLimits();
                // ACTIVE_PROCESS | PROCESS_MEMORY | JOB_MEMORY | KILL_ON_JOB_CLOSE.
                // No BREAKAWAY_OK or SILENT_BREAKAWAY_OK.
                limits.Basic.Flags = 0x8 | 0x100 | 0x200 | 0x2000;
                limits.Basic.ActiveProcesses = 1;
                limits.ProcessMemory = new UIntPtr((ulong)MemoryLimitBytes);
                limits.JobMemory = new UIntPtr((ulong)MemoryLimitBytes);
                Require(SetInformationJobObject(owned.job, 9, ref limits, (uint)Marshal.SizeOf(typeof(ExtendedLimits))), "clock_job_limits_failed");
                IntPtr size=IntPtr.Zero;
                int attributeCount=sid==null?2:4;
                InitializeProcThreadAttributeList(IntPtr.Zero, attributeCount, 0, ref size);
                if (size == IntPtr.Zero) throw new InvalidOperationException("clock_job_attributes_unavailable");
                list=Marshal.AllocHGlobal(size);
                Require(InitializeProcThreadAttributeList(list, attributeCount, 0, ref size), "clock_job_attributes_failed");
                initialized=true;
                if(sid!=null) {
                    byte[] bytes=new byte[sid.BinaryLength]; sid.GetBinaryForm(bytes,0);
                    sidBytes=Marshal.AllocHGlobal(bytes.Length); Marshal.Copy(bytes,0,sidBytes,bytes.Length);
                    // Node initializes Winsock even for the read-only clock.
                    // LPAC requires registryRead for that initialization, but
                    // no internet/private-network or COM capability is granted.
                    Require(DeriveCapabilitySidsFromName("registryRead",out registryGroups,out registryGroupCount,out registrySids,out registrySidCount),"clock_job_registry_capability_failed");
                    if(registrySidCount!=1) throw new InvalidOperationException("clock_job_registry_capability_invalid");
                    var registryCapability=new SidAndAttributes {Sid=Marshal.ReadIntPtr(registrySids),Attributes=4};
                    capabilityList=Marshal.AllocHGlobal(Marshal.SizeOf(typeof(SidAndAttributes)));
                    Marshal.StructureToPtr(registryCapability,capabilityList,false);
                    var securityCapabilities=new SecurityCapabilities {AppContainerSid=sidBytes,Capabilities=capabilityList,CapabilityCount=1};
                    int capabilitySize=Marshal.SizeOf(typeof(SecurityCapabilities));
                    capabilities=Marshal.AllocHGlobal(capabilitySize);
                    Marshal.StructureToPtr(securityCapabilities,capabilities,false);
                    // SECURITY_CAPABILITIES has only the fixed registryRead SID.
                    Require(UpdateProcThreadAttribute(list,0,new IntPtr(0x20009),capabilities,new IntPtr(capabilitySize),IntPtr.Zero,IntPtr.Zero),"clock_job_container_failed");
                    packagePolicy=Marshal.AllocHGlobal(4); Marshal.WriteInt32(packagePolicy,1);
                    // ALL_APPLICATION_PACKAGES_POLICY / OPT_OUT: LPAC.
                    Require(UpdateProcThreadAttribute(list,0,new IntPtr(0x2000F),packagePolicy,new IntPtr(4),IntPtr.Zero,IntPtr.Zero),"clock_job_lpac_failed");
                }
                jobList=Marshal.AllocHGlobal(IntPtr.Size);
                Marshal.WriteIntPtr(jobList, owned.job);
                // PROC_THREAD_ATTRIBUTE_JOB_LIST binds at creation, eliminating
                // the unowned-child window between CreateProcess and Assign.
                Require(UpdateProcThreadAttribute(list, 0, new IntPtr(0x2000D), jobList, new IntPtr(IntPtr.Size), IntPtr.Zero, IntPtr.Zero), "clock_job_assignment_failed");
                var security=new SecurityAttributes {Size=(uint)Marshal.SizeOf(typeof(SecurityAttributes)),Inherit=1};
                Require(CreatePipe(out childInput,out owned.inputPipe,ref security,4096),"clock_job_pipe_failed");
                Require(CreatePipe(out owned.outputPipe,out childOutput,ref security,4096),"clock_job_pipe_failed");
                Require(CreatePipe(out owned.errorPipe,out childError,ref security,4096),"clock_job_pipe_failed");
                foreach(IntPtr parent in new IntPtr[]{owned.inputPipe,owned.outputPipe,owned.errorPipe})
                    Require(SetHandleInformation(parent,1,0),"clock_job_pipe_inheritance_failed");
                handleList=Marshal.AllocHGlobal(IntPtr.Size*3);
                Marshal.WriteIntPtr(handleList,0,childInput);
                Marshal.WriteIntPtr(handleList,IntPtr.Size,childOutput);
                Marshal.WriteIntPtr(handleList,IntPtr.Size*2,childError);
                Require(UpdateProcThreadAttribute(list,0,new IntPtr(0x20002),handleList,new IntPtr(IntPtr.Size*3),IntPtr.Zero,IntPtr.Zero),"clock_job_handle_allowlist_failed");
                string systemRoot=Environment.GetEnvironmentVariable("SystemRoot");
                if (String.IsNullOrEmpty(systemRoot) || systemRoot.IndexOf('\0') >= 0)
                    throw new InvalidOperationException("clock_job_system_root_missing");
                string environmentText="SystemRoot="+systemRoot+"\0";
                if(sid!=null) {
                    IntPtr folderPointer=IntPtr.Zero;
                    try {
                        if(GetAppContainerFolderPath(sid.Value,out folderPointer)!=0)
                            throw new InvalidOperationException("clock_job_container_folder_failed");
                        string folder=Marshal.PtrToStringUni(folderPointer);
                        if(String.IsNullOrEmpty(folder)||!Path.IsPathRooted(folder))
                            throw new InvalidOperationException("clock_job_container_folder_invalid");
                        environmentText="APPDATA="+folder+"\0LOCALAPPDATA="+folder+"\0"+environmentText+
                            "TEMP="+Path.Combine(folder,"Temp")+"\0TMP="+Path.Combine(folder,"Temp")+
                            "\0USERPROFILE="+folder+"\0windir="+systemRoot+"\0";
                    } finally { if(folderPointer!=IntPtr.Zero) Marshal.FreeCoTaskMem(folderPointer); }
                }
                environment=Marshal.StringToHGlobalUni(environmentText+"\0");
                var startup=new StartupInfoEx();
                startup.Startup.Size=(uint)Marshal.SizeOf(typeof(StartupInfoEx));
                startup.Startup.Flags=0x100; // STARTF_USESTDHANDLES.
                startup.Startup.Input=childInput; startup.Startup.Output=childOutput; startup.Startup.Error=childError;
                startup.Attributes=list;
                ProcessInfo result;
                // SUSPENDED | UNICODE_ENVIRONMENT | EXTENDED_STARTUPINFO | NO_WINDOW.
                Require(CreateProcess(Path.GetFullPath(runtime), new StringBuilder(command), IntPtr.Zero, IntPtr.Zero,
                    true, 0x4 | 0x400 | 0x80000 | 0x08000000, environment, Path.GetDirectoryName(Path.GetFullPath(entry)), ref startup, out result), "clock_job_process_failed");
                owned.process=result.Process; owned.thread=result.Thread; owned.ProcessId=result.ProcessId;
                return owned;
            } catch { owned.Dispose(); throw; }
            finally {
                if (initialized) DeleteProcThreadAttributeList(list);
                if (list != IntPtr.Zero) Marshal.FreeHGlobal(list);
                if (jobList != IntPtr.Zero) Marshal.FreeHGlobal(jobList);
                if (handleList != IntPtr.Zero) Marshal.FreeHGlobal(handleList);
                if (environment != IntPtr.Zero) Marshal.FreeHGlobal(environment);
                if (sidBytes != IntPtr.Zero) Marshal.FreeHGlobal(sidBytes);
                if (capabilities != IntPtr.Zero) Marshal.FreeHGlobal(capabilities);
                if (packagePolicy != IntPtr.Zero) Marshal.FreeHGlobal(packagePolicy);
                if (capabilityList != IntPtr.Zero) Marshal.FreeHGlobal(capabilityList);
                FreeCapabilityArray(registryGroups,registryGroupCount);
                FreeCapabilityArray(registrySids,registrySidCount);
                Close(ref childInput); Close(ref childOutput); Close(ref childError);
            }
        }
        private static void ValidateJobName(string name) {
            const string prefix="Local\\CasimirBot.ClockLease."; Guid nonce;
            if(name==null || !name.StartsWith(prefix,StringComparison.Ordinal) ||
                !Guid.TryParseExact(name.Substring(prefix.Length),"N",out nonce))
                throw new ArgumentException("clock_job_lease_name_invalid");
        }
        // Called only while holding the matching native isolation lease lock.
        // No PID lookup and no handle inherited by the child.
        internal static void RecoverNamedJob(string name) {
            ValidateJobName(name);
            IntPtr handle=OpenJobObject(0x4|0x8,false,name); // QUERY | TERMINATE.
            if(handle==IntPtr.Zero) {
                if(Marshal.GetLastWin32Error()==2) return;
                throw new InvalidOperationException("clock_job_recovery_open_failed");
            }
            try {
                Require(TerminateJobObject(handle,125),"clock_job_recovery_stop_failed");
                var watch=Stopwatch.StartNew();
                do {
                    BasicAccounting stats;
                    Require(QueryAccounting(handle,1,out stats,(uint)Marshal.SizeOf(typeof(BasicAccounting)),IntPtr.Zero),"clock_job_recovery_query_failed");
                    if(stats.ActiveProcesses==0) return;
                    Thread.Sleep(10);
                } while(watch.ElapsedMilliseconds<3000);
                throw new InvalidOperationException("clock_job_recovery_stop_unconfirmed");
            } finally { CloseHandle(handle); }
        }
        private static void FreeCapabilityArray(IntPtr array,uint count) {
            if(array==IntPtr.Zero) return;
            for(uint index=0;index<count;index++) LocalFree(Marshal.ReadIntPtr(array,(int)index*IntPtr.Size));
            LocalFree(array);
        }
        private static void Close(ref IntPtr handle) {
            IntPtr current=Interlocked.Exchange(ref handle,IntPtr.Zero);
            if(current!=IntPtr.Zero) CloseHandle(current);
        }
        private void FailIo(string code) {
            Interlocked.CompareExchange(ref ioFailure,code,null);
            TerminateJobObject(job,125);
        }
        private byte[] ReadBounded(IntPtr handle, int limit, string failure) {
            try {
                using(var output=new MemoryStream()) {
                    byte[] buffer=new byte[4096]; uint count;
                    while(true) {
                        if(!ReadFile(handle,buffer,(uint)buffer.Length,out count,IntPtr.Zero)) {
                            if(Marshal.GetLastWin32Error()==109) break; // Broken pipe: child closed its endpoint.
                            FailIo("clock_job_pipe_read_failed"); return new byte[0];
                        }
                        if(count==0) break;
                        if(output.Length+count>limit) { FailIo(failure); return new byte[0]; }
                        output.Write(buffer,0,(int)count);
                    }
                    return output.ToArray();
                }
            } catch { FailIo("clock_job_pipe_read_failed"); return new byte[0]; }
        }
        // One exchange per suspended child. Native caller validates the typed
        // request/result; this layer supplies only bounded byte transport.
        public byte[] Exchange(byte[] input, int timeoutMs) {
            Open();
            if(resumed) throw new InvalidOperationException("clock_job_already_resumed");
            if(input==null || input.Length>65536 || timeoutMs<1 || timeoutMs>5000)
                throw new ArgumentException("clock_job_input_invalid");
            byte[] frozen=(byte[])input.Clone();
            Task<byte[]> output=Task.Run(()=>ReadBounded(outputPipe,65536,"clock_job_stdout_limit"));
            Task<byte[]> error=Task.Run(()=>ReadBounded(errorPipe,4096,"clock_job_stderr_limit"));
            Task writer=Task.Run(()=>{
                try { uint written;
                    if(frozen.Length>0 && (!WriteFile(inputPipe,frozen,(uint)frozen.Length,out written,IntPtr.Zero) || written!=frozen.Length))
                        FailIo("clock_job_pipe_write_failed");
                } catch { FailIo("clock_job_pipe_write_failed"); }
                finally { Close(ref inputPipe); }
            });
            try {
                Resume();
                if(!WaitForExit((uint)timeoutMs)) { FailIo("clock_job_deadline_expired"); StopAndWait(); }
                if(!Task.WaitAll(new Task[]{output,error,writer},3000)) {
                    StopAndWait(); throw new InvalidOperationException("clock_job_io_stop_unconfirmed");
                }
                if(ioFailure!=null) throw new InvalidOperationException(ioFailure);
                if(ExitCode!=0) throw new InvalidOperationException("clock_job_process_failed");
                if(error.Result.Length!=0) throw new InvalidOperationException("clock_job_stderr_present");
                return output.Result;
            } finally { Close(ref inputPipe); Close(ref outputPipe); Close(ref errorPipe); }
        }
        private void Open() { if (disposed) throw new ObjectDisposedException("EnvironmentClockJob"); }
        public void Resume() {
            Open(); if (resumed) throw new InvalidOperationException("clock_job_already_resumed");
            Require(ResumeThread(thread) == 1, "clock_job_resume_failed"); resumed=true;
        }
        public bool WaitForExit(uint milliseconds) {
            Open(); uint state=WaitForSingleObject(process, milliseconds);
            if (state == 0) return true;
            if (state == 258) return false;
            throw new InvalidOperationException("clock_job_wait_failed");
        }
        public uint ExitCode {
            get { Open(); uint code; Require(GetExitCodeProcess(process,out code),"clock_job_exit_query_failed"); return code; }
        }
        public ulong PeakJobMemory {
            get { Open(); ExtendedLimits limits;
                Require(QueryInformationJobObject(job,9,out limits,(uint)Marshal.SizeOf(typeof(ExtendedLimits)),IntPtr.Zero),"clock_job_memory_query_failed");
                return limits.PeakJobMemory.ToUInt64(); }
        }
        public void StopAndWait() {
            Open(); Require(TerminateJobObject(job,125),"clock_job_stop_failed");
            if (!WaitForExit(3000)) throw new InvalidOperationException("clock_job_stop_unconfirmed");
        }
        public void Dispose() {
            if (disposed) return;
            disposed=true;
            // Closing this sole handle kills the job even on failure or owner
            // process death. No PID-based lookup or termination is performed.
            if (job != IntPtr.Zero) { CloseHandle(job); job=IntPtr.Zero; }
            Close(ref inputPipe); Close(ref outputPipe); Close(ref errorPipe);
            if (thread != IntPtr.Zero) { CloseHandle(thread); thread=IntPtr.Zero; }
            if (process != IntPtr.Zero) { CloseHandle(process); process=IntPtr.Zero; }
            GC.SuppressFinalize(this);
        }
        ~EnvironmentClockJob() { Dispose(); }
    }
}
