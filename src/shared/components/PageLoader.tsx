import { cn } from "@/lib/utils";

export function PageLoader({ 
  message,
  className 
}: { 
  message?: string; 
  className?: string 
}) {
  return (
    <div className={cn("fixed inset-0 flex items-center justify-center z-50", className)}>
      <div className="loader"></div>
    </div>
  );
}