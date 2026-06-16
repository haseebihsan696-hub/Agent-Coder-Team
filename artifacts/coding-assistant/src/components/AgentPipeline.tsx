import React from "react";
import { AgentStep } from "@workspace/api-client-react";
import { CheckCircle2, CircleDashed, Loader2, XCircle, BrainCircuit, HardHat, Code2 } from "lucide-react";

interface AgentPipelineProps {
  steps: AgentStep[];
  isConnecting?: boolean;
}

export function AgentPipeline({ steps }: AgentPipelineProps) {
  // We expect steps to be for 'planner', 'architect', 'coder'
  const orderedAgents = ["planner", "architect", "coder"];
  
  const getAgentDetails = (agent: string) => {
    switch(agent) {
      case 'planner': return { label: "SYS.PLANNER", icon: BrainCircuit };
      case 'architect': return { label: "SYS.ARCHITECT", icon: HardHat };
      case 'coder': return { label: "SYS.CODER", icon: Code2 };
      default: return { label: `SYS.${agent.toUpperCase()}`, icon: CircleDashed };
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'done': return "text-[#39ff14] border-[#39ff14]";
      case 'running': return "text-primary border-primary shadow-[0_0_15px_rgba(0,240,255,0.4)]";
      case 'error': return "text-destructive border-destructive";
      default: return "text-muted-foreground border-muted";
    }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'done': return <CheckCircle2 className="w-5 h-5" />;
      case 'running': return <Loader2 className="w-5 h-5 animate-spin" />;
      case 'error': return <XCircle className="w-5 h-5" />;
      default: return <CircleDashed className="w-5 h-5" />;
    }
  };

  return (
    <div className="flex flex-col gap-6 font-mono">
      <div className="text-sm text-primary tracking-widest mb-2 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
        PIPELINE_STATUS
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {orderedAgents.map((agentName, index) => {
          const step = steps.find(s => s.agent === agentName) || {
            agent: agentName,
            status: "pending",
            message: "Awaiting execution sequence..."
          };
          
          const details = getAgentDetails(agentName);
          const Icon = details.icon;
          const statusColor = getStatusColor(step.status);
          const isRunning = step.status === "running";

          return (
            <div key={agentName} className={`relative p-4 rounded-md border bg-card/50 transition-all duration-300 ${statusColor} ${isRunning ? 'bg-primary/5' : ''}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Icon className="w-5 h-5" />
                  <span className="font-bold tracking-tight">{details.label}</span>
                </div>
                {getStatusIcon(step.status)}
              </div>
              <div className="text-xs text-foreground/80 min-h-[40px]">
                {step.message}
              </div>
              {step.detail && (
                <div className="mt-3 pt-3 border-t border-current/20 text-[10px] opacity-70 truncate" title={step.detail}>
                  &gt; {step.detail}
                </div>
              )}
              {index < orderedAgents.length - 1 && (
                <div className="hidden md:block absolute top-1/2 -right-4 w-4 h-[1px] bg-border transform -translate-y-1/2 z-10"></div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
