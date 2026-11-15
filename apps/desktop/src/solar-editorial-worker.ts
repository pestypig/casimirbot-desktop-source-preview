import { createHash } from "node:crypto";
import { OpenAiResponsesTextProvider, managedTextCostMicros, managedTextReservationMicros } from "../../../server/services/helix-account/managed-ai-text-turn";
import { SOLAR_TEXT_PRICE,solarExplanationPrompt } from "../../../server/services/solar-research/solar-explanation-contract";
import type { SolarAnalysisClaim } from "../../../server/services/solar-research/solar-reasoning";
import type { ActiveDesktopAccount } from "./active-account-session";
import type { SolarEditorialWorkerView } from "../../../shared/desktop-solar-editorial";

const origin="https://casimirbot.com/api/discord/solar/feed/reasoning/worker";
type Frame={url:string};type Sender={mainFrame:Frame;isDestroyed:()=>boolean};
type Event={sender:Sender;senderFrame?:Frame|null};
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const digest=(value:string)=>createHash("sha256").update(value).digest("hex");
type NativeBudget={id:string;profile:string;keyHash:string;tokenHash:string;until:number;
  maximumMicros:number;maximumCalls:number;committedMicros:number;calls:number;blocked:boolean;claims:Set<string>};
const integer=(value:unknown,max:number)=>typeof value==="number"&&Number.isSafeInteger(value)&&value>=0&&value<=max;
const amount=(value:unknown)=>typeof value==="string"&&/^(0|[1-9]\d*)$/.test(value)?Number(value):value;
/** The scope token controls one operator budget only. It is retained in native memory, never returned by inspect. */
export function createSolarEditorialWorker(input:{
  mainSender:()=>Sender|undefined;trustedUrl:(url:string)=>boolean;readAccount:()=>Promise<ActiveDesktopAccount>;
  keyForProfile:(profile:string)=>string|null;approve:(summary:string)=>Promise<boolean>;
  fetchImpl?:typeof fetch;schedule?:(fn:()=>void)=>()=>void;
}) {
  const request=input.fetchImpl??fetch;
  let active:{token:string;profile:string;session:string;key:string;until:number;budget:NativeBudget}|null=null;
  // This is a second, native dispatch ceiling, not a grant or a replacement for
  // the durable domain ledger. Rearming in this process cannot reset its floors.
  // After process restart the authenticated domain ledger remains authoritative.
  const budgets=new Map<string,NativeBudget>();
  let generation=0;
  let busy=false,analyzed=0,state:SolarEditorialWorkerView["state"]="stopped",cancelTimer:(()=>void)|null=null;
  const view=(code?:string):SolarEditorialWorkerView=>({ok:!code,state,analyzed,...(code?{code}:{})});
  const api=async(token:string,path:string,body:object)=>{
    const response=await request(origin+path,{method:"POST",redirect:"error",signal:AbortSignal.timeout(20_000),
      headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify(body)});
    if(!response.ok)throw Error("solar_worker_authorization_or_service_unavailable");
    const length=Number(response.headers.get("content-length"));if(length>131072||!response.body)throw Error("solar_worker_response_invalid");
    const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
    try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;
      if(size>131072){await reader.cancel();throw Error("solar_worker_response_invalid");}chunks.push(part.value);}}
    finally{reader.releaseLock();}
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  };
  const stop=async(revoke=true)=>{
    generation++;const prior=active;active=null;cancelTimer?.();cancelTimer=null;state="stopped";
    if(prior&&revoke)await api(prior.token,"/stop",{}).catch(()=>undefined);
  };
  const current=async(a:NonNullable<typeof active>)=>{
    const account=await input.readAccount().catch(()=>null);
    return active===a&&Date.now()<a.until&&account?.profileId===a.profile&&account.sessionId===a.session&&
      account.accountType==="developer"&&input.keyForProfile(a.profile)===a.key;
  };
  const poll=async()=>{
    if(!active||busy)return;busy=true;const a=active;let claim:SolarAnalysisClaim|null=null,dispatched=false;
    try {
      if(!await current(a)){await stop();return;}
      if(a.budget.blocked||a.budget.calls>=a.budget.maximumCalls||a.budget.committedMicros>=a.budget.maximumMicros){await stop();return;}
      const response=await api(a.token,"/claim",{});claim=response.claim??null;
      if(!claim){if(active===a)state="idle";return;}
      const reserved=managedTextReservationMicros(claim.prompt,SOLAR_TEXT_PRICE),lease=Date.parse(claim.lease_until);
      if(!uuid.test(claim.id)||!uuid.test(claim.lease_id)||claim.budget_id!==a.budget.id||a.budget.claims.has(claim.id)||
        !Number.isFinite(lease)||lease<=Date.now()||lease>Date.now()+180_000||
        lease>a.until||claim.reserved_micros!==reserved||a.budget.committedMicros+reserved>a.budget.maximumMicros||
        claim.prompt!==solarExplanationPrompt(claim.event)||!await current(a))throw Error("solar_worker_claim_invalid");
      // No await between the last admission and charging the local reservation.
      // A failed/unknown provider or result submission never refunds this hold.
      a.budget.claims.add(claim.id);a.budget.calls++;a.budget.committedMicros+=reserved;dispatched=true;
      const provider=new OpenAiResponsesTextProvider({readServerKey:()=>a.key,fetchImpl:request});
      const answer=await provider.answer({prompt:claim.prompt,model:SOLAR_TEXT_PRICE.model,maxOutputTokens:SOLAR_TEXT_PRICE.maxOutputTokens});
      const cost=managedTextCostMicros(answer.inputTokens,answer.outputTokens,SOLAR_TEXT_PRICE);
      if(!integer(answer.outputTokens,SOLAR_TEXT_PRICE.maxOutputTokens)||cost>reserved)throw Error("solar_worker_usage_uncertain");
      if(!await current(a)){a.budget.blocked=true;await api(a.token,"/uncertain",{id:claim.id}).catch(()=>undefined);await stop();return;}
      const receipt=await api(a.token,"/result",{id:claim.id,lease_id:claim.lease_id,observation:{text:answer.text,
        provider_ref:answer.responseId,input_tokens:answer.inputTokens,output_tokens:answer.outputTokens}});
      if(receipt.recorded!==true)throw Error("solar_worker_result_unconfirmed");
      a.budget.committedMicros-=reserved-cost;analyzed++;
      if(active===a)state="analyzed";
    }catch{
      if(dispatched)a.budget.blocked=true;
      if(claim&&uuid.test(claim.id))await api(a.token,"/uncertain",{id:claim.id}).catch(()=>undefined);
      if(active===a){active=null;cancelTimer?.();cancelTimer=null;state="paused";}
    }finally{busy=false;}
  };
  const handle=async(event:Event,raw:unknown):Promise<SolarEditorialWorkerView>=>{
    const trusted=()=>event.sender===input.mainSender()&&!event.sender.isDestroyed()&&event.senderFrame===event.sender.mainFrame&&input.trustedUrl(event.senderFrame?.url??"");
    if(!trusted()||!raw||typeof raw!=="object"||Array.isArray(raw))return view("request_rejected");
    const r=raw as Record<string,unknown>;
    if(!["inspect","start","stop"].includes(String(r.action))||Object.keys(r).some(k=>!(r.action==="start"?["action","token"]:["action"]).includes(k)))return view("request_rejected");
    if(r.action==="stop"){await stop();return view();}
    if(r.action==="inspect")return view();
    if(active||busy||typeof r.token!=="string"||!/^solaredit_[A-Za-z0-9_-]{43}$/.test(r.token))return view("request_rejected");
    // Lock before the first await: two renderer requests cannot race approval.
    busy=true;const started=++generation;
    try {
      const account=await input.readAccount().catch(()=>null);
      if(!account||account.accountType!=="developer")return view("developer_pilot_required");
      const key=input.keyForProfile(account.profileId);if(!key)return view("selected_api_key_required");
      const {budget}=await api(r.token,"/status",{});
      const until=Date.parse(budget?.expires_at);
      const maximum=amount(budget?.maximum_micros),committed=amount(budget?.committed_micros);
      if(!uuid.test(budget?.id)||budget.active!==true||budget.paused_reason||!Number.isFinite(until)||until<=Date.now()||until>Date.now()+7*86400_000||
        !integer(maximum,100_000_000)||maximum===0||!integer(committed,maximum as number)||
        !integer(budget.maximum_calls,1000)||budget.maximum_calls===0||!integer(budget.calls,budget.maximum_calls))throw Error();
      const previous=budgets.get(budget.id),keyHash=digest(key),tokenHash=digest(r.token);
      if(previous&&(previous.blocked||previous.profile!==account.profileId||previous.keyHash!==keyHash||previous.tokenHash!==tokenHash||
        previous.until!==until||previous.maximumMicros!==maximum||previous.maximumCalls!==budget.maximum_calls||
        budget.calls<previous.calls||(committed as number)<previous.committedMicros))throw Error();
      if(!previous&&budgets.size>=32)throw Error();
      if(budget.calls>=budget.maximum_calls||(committed as number)>=Number(maximum))return view("budget_exhausted");
      if(generation!==started||!trusted())return view("approval_not_current");
      const approved=await input.approve(`Use this developer profile's selected OpenAI API key (gpt-6-luna) for shared solar explanations?\n`+
        `Platform allocation: up to $${(Number(budget.maximum_micros)/1e6).toFixed(6)}, ${budget.maximum_calls} explanations, expires ${new Date(until).toLocaleString()}.\n`+
        `Remaining at review: $${((Number(maximum)-Number(committed))/1e6).toFixed(6)}, ${budget.maximum_calls-budget.calls} explanations. Costs use ${SOLAR_TEXT_PRICE.revision}; provider billing is separate.\n`+
        "The API project pays. Subscriber allowances are untouched. Only analysis posts are authorized; no program actions.");
      const next=await input.readAccount();
      if(!approved||generation!==started||!trusted()||next.accountType!=="developer"||next.sessionId!==account.sessionId||next.profileId!==account.profileId||
        input.keyForProfile(account.profileId)!==key||Date.now()>=until)return view("approval_not_current");
      const local:NativeBudget=previous??{id:budget.id,profile:account.profileId,keyHash,tokenHash,until,
        maximumMicros:maximum as number,maximumCalls:budget.maximum_calls,committedMicros:committed as number,calls:budget.calls,blocked:false,claims:new Set()};
      local.committedMicros=committed as number;local.calls=budget.calls;budgets.set(local.id,local);
      active={token:r.token,profile:account.profileId,session:account.sessionId,key,until,budget:local};state="running";analyzed=0;
      cancelTimer=input.schedule?.(()=>void poll())??(()=>{const timer=setInterval(()=>void poll(),30_000);timer.unref();return()=>clearInterval(timer);})();
    }catch{return view("service_unavailable");}finally{busy=false;}
    void poll();return view();
  };
  return {handle,stop,poll};
}
