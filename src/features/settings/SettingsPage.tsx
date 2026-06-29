import { useState, useRef } from "react";
import { AppLayout } from "@/shared/layouts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/ui";
import { Button } from "@/shared/ui";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/shared/ui";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/shared/hooks";
import { Settings, Trash2, RefreshCw, AlertTriangle, Download, Upload } from "lucide-react";
import { useResetAllData } from "@/api-client";
import { HeroStrip } from "@/shared/ui";
import {
  exportBackup,
  downloadBackup,
  validateBackup,
  importBackup,
  createEmergencyBackup,
  restoreEmergencyBackup,
  updateBackupHistory,
  getBackupHistory,
} from "@/services/backup.service";

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [showResetDialog, setShowResetDialog] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resetAllDataMutation = useResetAllData();
  const backupHistory = getBackupHistory();

  const handleExportBackup = () => {
    try {
      const backup = exportBackup();
      if (!backup) {
        toast({
          title: "Error",
          description: "No data available to export.",
          variant: "destructive",
        });
        return;
      }
      downloadBackup(backup);
      updateBackupHistory(backup, "export");
      toast({
        title: "Backup Exported",
        description: "Your data has been downloaded successfully.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to export backup. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleImportBackup = async (file: File) => {
    let emergencyBackup: string | null = null;
    
    try {
      emergencyBackup = createEmergencyBackup();
      
      const backup = await validateBackup(file);
      
      const success = importBackup(backup);
      
      if (success) {
        updateBackupHistory(backup, "import");
        queryClient.clear();
        toast({
          title: "Backup Imported",
          description: "Your data has been restored successfully.",
        });
        setTimeout(() => {
          window.location.href = "/";
        }, 1000);
      } else {
        throw new Error("Import failed");
      }
    } catch (e) {
      if (emergencyBackup) {
        restoreEmergencyBackup(emergencyBackup);
      }
      const message = e instanceof Error ? e.message : "Failed to import backup.";
      toast({
        title: "Import Failed",
        description: message,
        variant: "destructive",
      });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImportBackup(file);
    }
    e.target.value = "";
  };

  const handleResetAllData = () => {
    resetAllDataMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.clear();
        setShowResetDialog(false);
        toast({
          title: "Success",
          description: "All data has been reset. The app is now fresh and ready to use.",
        });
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
        <HeroStrip
          icon={<Settings className="w-6 h-6" />}
          title="Settings"
          subtitle="Manage your app preferences and data"
        />

        <div className="space-y-4">
          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-bold">Data Backup</CardTitle>
              <CardDescription>Export and import your study data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <Button 
                  onClick={handleExportBackup}
                  className="gap-2 flex-1 sm:flex-none"
                >
                  <Download className="w-4 h-4" />
                  Export Data
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => fileInputRef.current?.click()}
                  className="gap-2 flex-1 sm:flex-none"
                >
                  <Upload className="w-4 h-4" />
                  Import Data
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>
              {backupHistory.lastExport && (
                <p className="text-xs text-muted-foreground">
                  Last backup: {new Date(backupHistory.lastExport).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              )}
              {backupHistory.backups.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-semibold mb-2">Recent Backups</p>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {backupHistory.backups.slice(0, 5).map((b) => (
                      <div key={b.id} className="text-xs p-2 rounded-lg bg-muted/30">
                        <p className="font-medium">{b.fileName}</p>
                        <p className="text-muted-foreground">
                          {new Date(b.exportedAt).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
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
                  <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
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