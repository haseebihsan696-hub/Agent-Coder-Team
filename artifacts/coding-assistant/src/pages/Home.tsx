import { useState, useEffect, useRef } from "react";
import { useGenerateProject, useGetJobStatus, useGetExamples, getGetJobStatusQueryKey } from "@workspace/api-client-react";
import { AgentPipeline } from "@/components/AgentPipeline";
import { FileViewer } from "@/components/FileViewer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Download, TerminalSquare, Loader2, Sparkles, AlertCircle, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";

function useElapsedTime(running: boolean) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (running) {
      startRef.current = Date.now();
      setElapsed(0);
      const id = setInterval(() => {
        setElapsed(Math.floor((Date.now() - (startRef.current ?? Date.now())) / 1000));
      }, 1000);
      return () => clearInterval(id);
    } else {
      startRef.current = null;
    }
  }, [running]);

  return elapsed;
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const { data: examplesData, isLoading: isLoadingExamples } = useGetExamples();
  const generateMutation = useGenerateProject();

  const { data: jobStatus } = useGetJobStatus(jobId ?? "", {
    query: {
      enabled: !!jobId,
      queryKey: jobId ? getGetJobStatusQueryKey(jobId) : ["__disabled__"],
      refetchInterval: (query: any) => {
        const status = query?.state?.data?.status;
        return status === "done" || status === "error" ? false : 2000;
      },
    },
  });

  const status = jobStatus?.status;
  const isActive = submitted && (status === "pending" || status === "running" || generateMutation.isPending);
  const isDone = status === "done";
  const isError = status === "error";

  const elapsed = useElapsedTime(isActive);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setJobId(null);
    setSubmitted(true);
    generateMutation.mutate(
      { data: { prompt } },
      {
        onSuccess: (data) => setJobId(data.jobId),
        onError: () => {
          toast.error("Failed to reach the agent service. Make sure it is running.");
          setSubmitted(false);
        },
      }
    );
  };

  const handleReset = () => {
    setJobId(null);
    setSubmitted(false);
    generateMutation.reset();
  };

  const handleDownload = () => {
    if (!jobId) return;
    window.open(`/api/agent/jobs/${jobId}/download`, "_blank");
  };

  const showProgress = submitted;

  return (
    <div className="min-h-screen w-full flex flex-col bg-background text-foreground selection:bg-primary/30 font-sans">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TerminalSquare className="w-5 h-5 text-primary" />
            <span className="font-mono font-bold tracking-tight text-primary">AGENT_FACTORY</span>
          </div>
          <div className="flex items-center gap-2">
            {isActive && (
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {String(Math.floor(elapsed / 60)).padStart(2, "0")}:{String(elapsed % 60).padStart(2, "0")} elapsed
              </span>
            )}
            {showProgress && (
              <Button
                onClick={handleReset}
                variant="ghost"
                size="sm"
                className="font-mono text-xs text-muted-foreground hover:text-foreground"
                data-testid="button-reset"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                New Project
              </Button>
            )}
            {isDone && (
              <Button
                onClick={handleDownload}
                variant="outline"
                size="sm"
                className="font-mono text-xs border-primary/50 text-primary hover:bg-primary/10"
                data-testid="button-download"
              >
                <Download className="w-4 h-4 mr-2" />
                Download ZIP
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 max-w-6xl flex flex-col gap-8">
        {/* Input Section */}
        {!showProgress && (
          <div className="w-full max-w-3xl mx-auto mt-12 flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="text-center space-y-2 mb-4">
              <h1 className="text-4xl font-bold tracking-tighter text-white">Initialize Construct</h1>
              <p className="text-muted-foreground font-mono text-sm">Describe a project. Three AI agents will build it.</p>
            </div>

            <form onSubmit={handleSubmit} className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/50 to-primary/10 rounded-lg blur opacity-20 group-hover:opacity-40 transition duration-500" />
              <div className="relative bg-card border border-border rounded-lg shadow-2xl flex flex-col">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the system to be generated..."
                  className="min-h-[120px] resize-none bg-transparent border-none focus-visible:ring-0 text-lg p-6 font-mono placeholder:text-muted-foreground/50 text-white"
                  data-testid="input-prompt"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit(e as any);
                  }}
                />
                <div className="p-4 border-t border-border flex justify-between items-center bg-muted/20">
                  <div className="text-xs text-muted-foreground font-mono flex items-center gap-2">
                    <Sparkles className="w-3 h-3 text-primary" />
                    Planner → Architect → Coder
                  </div>
                  <Button
                    type="submit"
                    disabled={!prompt.trim()}
                    className="font-mono bg-primary text-primary-foreground hover:bg-primary/90 min-w-[140px]"
                    data-testid="button-execute"
                  >
                    Execute
                  </Button>
                </div>
              </div>
            </form>

            <div className="flex flex-col gap-3">
              <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Example prompts</div>
              <div className="flex flex-wrap gap-2">
                {isLoadingExamples
                  ? [1, 2, 3].map((i) => (
                      <div key={i} className="h-8 w-28 bg-muted animate-pulse rounded-md" />
                    ))
                  : examplesData?.examples.map((example, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setPrompt(example.prompt)}
                        className="px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted/50 hover:border-primary/50 text-sm font-mono text-muted-foreground hover:text-primary transition-all text-left truncate max-w-[220px]"
                        title={example.prompt}
                        data-testid={`button-example-${i}`}
                      >
                        {example.title}
                      </button>
                    ))}
              </div>
            </div>
          </div>
        )}

        {/* Progress & Output Section */}
        {showProgress && (
          <div className="flex flex-col gap-6 w-full animate-in fade-in duration-500">
            {/* Prompt recap */}
            <div className="font-mono text-xs text-muted-foreground border border-border/40 rounded-md px-4 py-2 bg-card/30 truncate">
              <span className="text-primary mr-2">&gt;</span>
              {prompt}
            </div>

            <Card className="bg-card border-border/50 shadow-lg overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
              <CardContent className="p-6">
                <AgentPipeline
                  steps={jobStatus?.steps ?? []}
                  isConnecting={generateMutation.isPending || (!jobStatus && submitted)}
                />
              </CardContent>
            </Card>

            {isActive && (
              <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground px-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
                Agents are working — this typically takes 30–90 seconds. Do not close the tab.
              </div>
            )}

            {isError && (
              <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive flex items-center gap-3 font-mono text-sm">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{jobStatus?.error ?? "An unknown error occurred."}</span>
              </div>
            )}

            {isDone && jobStatus?.projectName && (
              <div className="font-mono text-sm border border-primary/20 bg-primary/5 rounded-md px-4 py-3 flex items-center justify-between">
                <div>
                  <span className="text-primary font-bold">{jobStatus.projectName}</span>
                  {jobStatus.projectDescription && (
                    <span className="text-muted-foreground ml-3">— {jobStatus.projectDescription}</span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">{jobStatus.files.length} files</span>
              </div>
            )}

            {jobStatus?.files && jobStatus.files.length > 0 && (
              <div
                className="flex-1 min-h-[600px] border border-border/50 rounded-lg overflow-hidden shadow-2xl relative bg-[#0d0d0f] scanline"
                data-testid="file-viewer"
              >
                <FileViewer files={jobStatus.files} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
