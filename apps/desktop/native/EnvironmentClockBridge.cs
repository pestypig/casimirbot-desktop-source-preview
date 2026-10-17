using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

namespace CasimirBot.Desktop.Native {
    // Internal native transport, not a public CLI or an authorization boundary
    // against arbitrary code already running as the same Windows user.
    public static class EnvironmentClockBridge {
        [DllImport("kernel32.dll",SetLastError=true)] private static extern IntPtr OpenProcess(uint access,bool inherit,uint pid);
        [DllImport("kernel32.dll",SetLastError=true)] private static extern uint WaitForSingleObject(IntPtr handle,uint timeout);
        private static byte[] ReadExact(Stream input,int length) {
            byte[] buffer=new byte[length]; int offset=0;
            while(offset<length) {
                int count=input.Read(buffer,offset,length-offset);
                if(count==0) throw new InvalidOperationException("clock_bridge_input_closed");
                offset+=count;
            }
            return buffer;
        }
        private static void WatchOwner(uint pid) {
            // Captured before the prepared/GO handshake, so a queued request
            // from a dead owner can never start its suspended child.
            IntPtr owner=OpenProcess(0x100000,false,pid); // SYNCHRONIZE only.
            if(owner==IntPtr.Zero) throw new InvalidOperationException("clock_bridge_owner_missing");
            var watch=new Thread(()=>{
                if(WaitForSingleObject(owner,0xFFFFFFFF)!=0) Environment.Exit(126);
                Environment.Exit(125); // Kernel closes job/lock; journal survives.
            });
            watch.IsBackground=true; watch.Start();
            // The helper process owns this handle until exit. Closing it while
            // the watcher waits would be undefined; OS exit closes it instead.
        }
        public static int Main(string[] args) {
            try {
                uint owner;
                if(args.Length!=5 || !UInt32.TryParse(args[4],out owner) || owner==0 ||
                    owner==(uint)System.Diagnostics.Process.GetCurrentProcess().Id)
                    throw new InvalidOperationException("clock_bridge_arguments_invalid");
                WatchOwner(owner);
                if(args[0]=="recover") {
                    EnvironmentClockIsolationLease.Recover(args[1]);
                    Console.WriteLine("{\"type\":\"recovered\",\"version\":1}"); return 0;
                }
                if(args[0]!="execute") throw new InvalidOperationException("clock_bridge_operation_invalid");
                Stream input=Console.OpenStandardInput();
                byte[] lengthBytes=ReadExact(input,4);
                int length=BitConverter.ToInt32(lengthBytes,0);
                if(length<1 || length>65536) throw new InvalidOperationException("clock_bridge_input_invalid");
                byte[] request=ReadExact(input,length),output;
                using(var lease=EnvironmentClockIsolationLease.Create(args[1],args[2],args[3])) {
                    var job=lease.StartSuspended();
                    Console.WriteLine("{\"type\":\"prepared\",\"version\":1,\"pid\":"+job.ProcessId+"}");
                    Console.Out.Flush();
                    // Native host rechecks current authority before sending G.
                    if(input.ReadByte()!=0x47) throw new InvalidOperationException("clock_bridge_go_required");
                    var cancellation=new Thread(()=>{
                        try { input.ReadByte(); } catch { }
                        Environment.Exit(125); // EOF or any subsequent byte cancels.
                    });
                    cancellation.IsBackground=true;cancellation.Start();
                    output=job.Exchange(request,5000);
                }
                // Result publication follows confirmed job/profile cleanup.
                Console.WriteLine("{\"type\":\"result\",\"version\":1,\"outputBase64\":\""+Convert.ToBase64String(output)+"\"}");
                return 0;
            } catch(Exception error) {
                string code=error.Message;
                if(!System.Text.RegularExpressions.Regex.IsMatch(code,"^clock_[a-z_]+$")) code="clock_bridge_failed";
                Console.Error.WriteLine(code);return 1;
            }
        }
    }
}
