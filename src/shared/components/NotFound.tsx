import { EmptyState } from "@/shared/ui";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <EmptyState
      icon={FileQuestion}
      title="Page not found"
      description="The page you're looking for doesn't exist or has been moved."
    />
  );
}