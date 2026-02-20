import { invoke } from "@tauri-apps/api/core";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PopoverFooter() {
  const handleClick = () => {
    invoke("open_dashboard");
  };

  return (
    <div className="flex w-full justify-center pt-0.5">
      <Button
        variant="outline"
        className="h-8 w-full gap-1.5 rounded-md text-sm font-medium"
        onClick={handleClick}
      >
        Open Dashboard
        <ArrowRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
