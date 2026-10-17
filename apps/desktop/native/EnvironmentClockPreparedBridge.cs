using System;
using System.IO;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading;

namespace CasimirBot.Desktop.Native {
    // Private candidate transport only. Readiness is not account admission.
    // The trusted host must revalidate the request and authority before GO,
    // enforce its original deadline, and reconcile the lease after any failure.
    public static class EnvironmentClockPreparedBridge {
        [DllImport("kernel32.dll",SetLastError=true)] private static extern IntPtr OpenProcess(uint access,bool inherit,uint pid);
        [DllImport("kernel32.dll",SetLastError=true)] private static extern uint WaitForSingleObject(IntPtr handle,uint timeout);

        private sealed class PhaseDeadline : IDisposable {
            private readonly object gate=new object();
            private Timer timer;
            private long generation, due;
            private readonly Stopwatch clock=Stopwatch.StartNew();
            private string code;
            private void Check() {
                if(timer!=null && clock.ElapsedMilliseconds>=due) throw new InvalidOperationException(code);
            }
            public void Arm(int milliseconds,string error) {
                lock(gate) {
                    Check(); generation++; if(timer!=null) timer.Dispose();
                    long captured=generation; code=error; due=clock.ElapsedMilliseconds+milliseconds;
                    timer=new Timer(_=>{
                        lock(gate) {
                            if(generation!=captured) return;
                            Console.Error.WriteLine(error);
                            // OS closes the job; caller must recover profile/ACLs.
                            Environment.Exit(124);
                        }
                    },null,milliseconds,Timeout.Infinite);
                }
            }
            public void Complete() { lock(gate) { Check(); generation++; if(timer!=null) timer.Dispose(); timer=null; } }
            public void Dispose() { lock(gate) { generation++; if(timer!=null) timer.Dispose(); timer=null; } }
        }
        private static byte[] ReadExact(Stream input,int length) {
            byte[] bytes=new byte[length]; int offset=0;
            while(offset<length) {
                int count=input.Read(bytes,offset,length-offset);
                if(count==0) throw new InvalidOperationException("clock_bridge_input_closed");
                offset+=count;
            }
            return bytes;
        }
        private static void WatchOwner(uint pid) {
            IntPtr owner=OpenProcess(0x100000,false,pid);
            if(owner==IntPtr.Zero) throw new InvalidOperationException("clock_bridge_owner_missing");
            var watcher=new Thread(()=>{ WaitForSingleObject(owner,0xFFFFFFFF); Environment.Exit(125); });
            watcher.IsBackground=true; watcher.Start(); // Handle belongs to this process until exit.
        }
        public static int Main(string[] args) {
            try {
                uint owner;
                if(args.Length!=5 || !UInt32.TryParse(args[4],out owner) || owner==0 ||
                    owner==(uint)Process.GetCurrentProcess().Id)
                    throw new InvalidOperationException("clock_bridge_arguments_invalid");
                WatchOwner(owner);
                using(var phase=new PhaseDeadline()) {
                    phase.Arm(10000,"clock_preparation_timeout");
                    if(args[0]=="recover") {
                        EnvironmentClockIsolationLease.Recover(args[1]); phase.Complete();
                        Console.WriteLine("{\"type\":\"recovered\",\"version\":2}"); return 0;
                    }
                    if(args[0]!="prepare") throw new InvalidOperationException("clock_bridge_operation_invalid");
                    Stream input=Console.OpenStandardInput(); byte[] output;
                    using(var lease=EnvironmentClockIsolationLease.Create(args[1],args[2],args[3])) {
                        var job=lease.StartSuspended();
                        phase.Arm(5000,"clock_prepared_idle_timeout");
                        Console.WriteLine("{\"type\":\"ready\",\"version\":2,\"pid\":"+job.ProcessId+"}");
                        Console.Out.Flush();
                        int length=BitConverter.ToInt32(ReadExact(input,4),0);
                        if(length<1 || length>65536) throw new InvalidOperationException("clock_bridge_input_invalid");
                        byte[] request=ReadExact(input,length);
                        if(input.ReadByte()!=0x47) throw new InvalidOperationException("clock_bridge_go_required");
                        phase.Complete();
                        var cancellation=new Thread(()=>{
                            try { input.ReadByte(); } catch { }
                            Environment.Exit(125);
                        });
                        cancellation.IsBackground=true; cancellation.Start();
                        output=job.Exchange(request,5000);
                    }
                    Console.WriteLine("{\"type\":\"result\",\"version\":2,\"outputBase64\":\""+Convert.ToBase64String(output)+"\"}");
                    return 0;
                }
            } catch(Exception error) {
                string code=error.Message;
                if(!System.Text.RegularExpressions.Regex.IsMatch(code,"^clock_[a-z_]+$")) code="clock_bridge_failed";
                Console.Error.WriteLine(code); return 1;
            }
        }
    }
}
