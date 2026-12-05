export function requiresMfa(role:string,hasEnrollment:boolean,requireAgents:boolean){return role==="admin"||(role==="agent"&&(hasEnrollment||requireAgents));}
export function agentMfaRequired(){return process.env.AGENT_MFA_REQUIRED==="1";}
