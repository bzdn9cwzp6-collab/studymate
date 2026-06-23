import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Settings, Trash2, RefreshCw, AlertTriangle } from "lucide-react";
import { useResetAllData } from "@/api-client";
import { SectionHeader } from "@/components/ui/premium-components";

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const resetAllDataMutation = useResetAllData();

  const handleResetAllData = () => {
    resetAllDataMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.clear();
        setShowConfirmDialog(false);
        setTimeout(() => {
          toast({
            title: "Success",
            description: "All data has been reset. The app is now fresh and ready to use.",
          });
        }, 100);
        window.location.href = "/";
      },
onError: () => {
         toast({
           title: "Error",
           description: "Failed to reset data. Please try again.",
           variant: "destructive",
         });
      },
    });
  };

  return (
    <AppLayout>
      <div className="space-y-6 max-w-4xl">
        <div className="rounded-3xl border border-border/70 bg-gradient-to-br from-primary/10 via-background to-background p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Settings className="w-5 h-5 text-primary" />
            </div>
            <h1 className="text-3xl font-black tracking-tight text-foreground">Settings</h1>
          </div>
          <p className="text-sm text-muted-foreground">Manage your app preferences and data</p>
        </div>

        <div className="space-y-4">
          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-bold">Panel Settings</CardTitle>
              <CardDescription>Configure your study panels and preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-4">
                <p className="text-sm text-muted-foreground">Panel-level settings will be available here in future updates.</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-destructive/20 bg-destructive/[0.03] shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-bold text-destructive flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Danger Zone
              </CardTitle>
              <CardDescription>Irreversible actions that affect all your stored data</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-2xl border-2 border-destructive/30 bg-destructive/[0.05] p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground">Reset All Data</p>
                    <p className="text-sm text-muted-foreground">
                      This will permanently delete all your mocks, backlogs, study history, strength entries, mistakes, goals, and daily missions.
                      The app will reset to its initial state with default data.
                    </p>
                  </div>
                  <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm" className="gap-2 shrink-0">
                        <Trash2 className="w-4 h-4" />
                        Reset All Data
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2 text-destructive">
                          <AlertTriangle className="w-5 h-5" />
                          Are you sure?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. This will permanently delete:
                          <br />
                          <br />
                          • All mock test scores and history
                          <br />
                          • All backlog items
                          <br />
                          • All study sessions and time logs
                          <br />
                          • All strength map entries
                          <br />
                          • All mistakes logged
                          <br />
                          • All goals and progress
                          <br />
                          • All daily mission data
                          <br />
                          <br />
                          The app will reset to a fresh state with default planning data.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={handleResetAllData}
                          disabled={resetAllDataMutation.isPending}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          {resetAllDataMutation.isPending ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Resetting...</> : "Yes, Reset Everything"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}