import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export function PageLoader({ 
  message = "Loading...", 
  className 
}: { 
  message?: string; 
  className?: string 
}) {
  return (
    <div className={cn("flex items-center justify-center min-h-[400px]", className)}>
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl animate-pulse" />
          <Loader2 className="w-10 h-10 text-primary animate-spin relative z-10" />
        </div>
        <p className="text-sm font-medium text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}