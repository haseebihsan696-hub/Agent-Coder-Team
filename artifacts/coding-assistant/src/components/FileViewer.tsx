import React, { useState } from "react";
import { GeneratedFile } from "@workspace/api-client-react";
import { FileCode2, FolderTree, FileText } from "lucide-react";

interface FileViewerProps {
  files: GeneratedFile[];
}

export function FileViewer({ files }: FileViewerProps) {
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path || "");
  const selectedFile = files.find(f => f.path === selectedPath);

  // Group files by basic directory structure for a flatter tree
  const directories = Array.from(new Set(files.map(f => {
    const parts = f.path.split('/');
    parts.pop();
    return parts.join('/') || '/';
  })));

  return (
    <div className="flex h-full w-full bg-[#09090b] text-sm relative z-10 font-mono">
      {/* Sidebar / File Tree */}
      <div className="w-64 border-r border-border/50 bg-[#0d0d0f] flex flex-col terminal-scroll overflow-y-auto">
        <div className="p-3 border-b border-border/50 text-xs font-bold text-muted-foreground flex items-center gap-2 uppercase tracking-widest sticky top-0 bg-[#0d0d0f]/90 backdrop-blur">
          <FolderTree className="w-4 h-4" />
          FILE_SYSTEM
        </div>
        <div className="p-2 py-4 flex flex-col gap-1">
          {files.map((file) => {
            const isSelected = selectedPath === file.path;
            const parts = file.path.split('/');
            const name = parts.pop();
            const dir = parts.length > 0 ? parts.join('/') + '/' : '';
            
            return (
              <button
                key={file.path}
                onClick={() => setSelectedPath(file.path)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-sm text-left transition-colors
                  ${isSelected ? 'bg-primary/10 text-primary border border-primary/20' : 'text-muted-foreground hover:bg-muted/30 hover:text-foreground border border-transparent'}
                `}
              >
                {name?.match(/\.(tsx?|jsx?|css|html|json)$/) ? <FileCode2 className="w-4 h-4 shrink-0" /> : <FileText className="w-4 h-4 shrink-0" />}
                <div className="truncate flex-1">
                  {dir && <span className="opacity-40">{dir}</span>}
                  <span>{name}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#000000]">
        <div className="h-10 border-b border-border/50 flex items-center px-4 bg-[#0d0d0f]">
          <div className="text-xs text-muted-foreground tracking-wide flex items-center gap-2">
            <span className="text-primary">&gt;</span> {selectedPath}
          </div>
        </div>
        <div className="flex-1 overflow-auto terminal-scroll p-4">
          <pre className="text-sm font-mono leading-relaxed bg-transparent text-gray-300">
            <code className="whitespace-pre-wrap break-all">
              {selectedFile?.content || "No content."}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
}
