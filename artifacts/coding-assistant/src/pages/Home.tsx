import React, { useState } from "react";
import { useGenerateProject, useGetJobStatus, useGetExamples, getGetJobStatusQueryKey } from "@workspace/api-client-react";
import { AgentPipeline } from "@/components/AgentPipeline";
import { FileViewer } from "@/components/FileViewer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Download, TerminalSquare, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);

  const { data: examplesData, isLoading: isLoadingExamples } = useGetExamples();
  const generateMutation = useGenerateProject();

  const { data: jobStatus } = useGetJobStatus(jobId || "", {
    query: {
      enabled: !!jobId && generateMutation.isSuccess,
      queryKey: jobId ? getGetJobStatusQueryKey(jobId) : ["dummy"],
      refetchInterval: (data: any) => {
        if (!data || !data.state) return 2000;
        return data.state.data?.status === "done" || data.state.data?.status === "error" ? false : 2000;
      }
    }
  });

  const isGenerating = generateMutation.isPending || (jobStatus && ["pending", "running"].includes(jobStatus.status));
  const isDone = jobStatus?.status === "done";
  const isError = jobStatus?.status === "error";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    
    setJobId(null);
    generateMutation.mutate({ data: { prompt } }, {
      onSuccess: (data) => {
        setJobId(data.jobId);
      },
      onError: () => {
        toast.error("Failed to start generation job");
      }
    });
  };

  const handleDownload = () => {
    if (!jobId) return;
    window.location.href = `/api/agent/jobs/${jobId}/download`;
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-background text-foreground selection:bg-primary/30 font-sans">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TerminalSquare className="w-5 h-5 text-primary" />
            <span className="font-mono font-bold tracking-tight text-primary">AGENT_FACTORY_V1</span>
          </div>
          {isDone && (
            <Button onClick={handleDownload} variant="outline" size="sm" className="font-mono text-xs border-primary/50 text-primary hover:bg-primary/10">
              <Download className="w-4 h-4 mr-2" />
              EXPORT_PROJECT
            </Button>
          )}
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 max-w-6xl flex flex-col gap-8">
        
        {/* Input Section */}
        {!jobId && !isGenerating && (
          <div className="w-full max-w-3xl mx-auto mt-12 flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="text-center space-y-2 mb-4">
              <h1 className="text-4xl font-bold tracking-tighter text-white">Initialize Construct</h1>
              <p className="text-muted-foreground font-mono text-sm">Awaiting natural language directives.</p>
            </div>
            
            <form onSubmit={handleSubmit} className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/50 to-primary/10 rounded-lg blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
              <div className="relative bg-card border border-border rounded-lg shadow-2xl flex flex-col">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the system to be generated..."
                  className="min-h-[120px] resize-none bg-transparent border-none focus-visible:ring-0 text-lg p-6 font-mono placeholder:text-muted-foreground/50 text-white"
                  disabled={isGenerating}
                />
                <div className="p-4 border-t border-border flex justify-between items-center bg-muted/20">
                  <div className="text-xs text-muted-foreground font-mono flex items-center gap-2">
                    <Sparkles className="w-3 h-3 text-primary" />
                    Powered by multi-agent consensus
                  </div>
                  <Button 
                    type="submit" 
                    disabled={!prompt.trim() || isGenerating}
                    className="font-mono bg-primary text-primary-foreground hover:bg-primary/90 min-w-[140px]"
                  >
                    {isGenerating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> EXECUTING</> : "EXECUTE"}
                  </Button>
                </div>
              </div>
            </form>

            <div className="flex flex-col gap-3">
              <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Available Templates</div>
              <div className="flex flex-wrap gap-2">
                {isLoadingExamples ? (
                  <div className="flex gap-2">
                    {[1,2,3].map(i => <div key={i} className="h-8 w-24 bg-muted animate-pulse rounded-md"></div>)}
                  </div>
                ) : examplesData?.examples.map((example, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPrompt(example.prompt)}
                    className="px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted/50 hover:border-primary/50 text-sm font-mono text-muted-foreground hover:text-primary transition-all text-left truncate max-w-[200px]"
                    title={example.prompt}
                  >
                    {example.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Progress & Output Section */}
        {(jobId || isGenerating) && (
          <div className="flex flex-col gap-6 w-full animate-in fade-in duration-500">
            <Card className="bg-card border-border/50 shadow-lg overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>
              <CardContent className="p-6">
                <AgentPipeline steps={jobStatus?.steps || []} />
              </CardContent>
            </Card>

            {isError && (
              <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive flex items-center gap-3 font-mono text-sm">
                <AlertCircle className="w-5 h-5" />
                <span>Job Failed: {jobStatus?.error || "Unknown error occurred"}</span>
              </div>
            )}

            {jobStatus?.files && jobStatus.files.length > 0 && (
              <div className="flex-1 min-h-[600px] border border-border/50 rounded-lg overflow-hidden shadow-2xl relative bg-[#0d0d0f] scanline">
                <FileViewer files={jobStatus.files} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
