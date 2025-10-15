import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Mail, Search, Inbox, Star, Archive, Trash, Send, 
  RefreshCw, Plus, MoreVertical, Reply, Forward
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Email } from "@shared/schema";

function getInitialsColor(email: string): string {
  const colors = [
    "bg-blue-500",
    "bg-green-500",
    "bg-purple-500",
    "bg-orange-500",
    "bg-pink-500",
    "bg-cyan-500",
  ];
  const hash = email.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
}

export default function MailPage() {
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [accountFilter, setAccountFilter] = useState<string>("all");
  const [composeOpen, setComposeOpen] = useState(false);
  const [replyMode, setReplyMode] = useState<"reply" | "forward" | null>(null);
  const [composeTo, setComposeTo] = useState("");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const { toast } = useToast();

  const { data: emails = [], isLoading } = useQuery<Email[]>({
    queryKey: ["/api/inbox"],
  });

  const syncMutation = useMutation({
    mutationFn: async () => await apiRequest("POST", "/api/inbox/sync", {}),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
      toast({
        title: "Sync Complete",
        description: `Synced ${data.synced} new emails`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Sync Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const sendMutation = useMutation({
    mutationFn: async (data: { to: string; subject: string; body: string; inReplyTo?: string }) =>
      await apiRequest("POST", "/api/inbox/send", data),
    onSuccess: () => {
      toast({
        title: "Email Sent",
        description: "Your email has been sent successfully",
      });
      setComposeOpen(false);
      setReplyMode(null);
      setComposeTo("");
      setComposeSubject("");
      setComposeBody("");
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Send",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: async ({ id, isRead }: { id: string; isRead: boolean }) =>
      await apiRequest("PATCH", `/api/inbox/${id}/read`, { isRead }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
    },
  });

  const markAsImportantMutation = useMutation({
    mutationFn: async ({ id, isImportant }: { id: string; isImportant: boolean }) =>
      await apiRequest("PATCH", `/api/inbox/${id}/important`, { isImportant }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
      toast({
        title: "Success",
        description: "Email updated",
      });
    },
  });

  const archiveMutation = useMutation({
    mutationFn: async ({ id, isArchived }: { id: string; isArchived: boolean }) =>
      await apiRequest("PATCH", `/api/inbox/${id}/archive`, { isArchived }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
      toast({
        title: "Success",
        description: "Email archived",
      });
      setSelectedEmail(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => await apiRequest("DELETE", `/api/inbox/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inbox"] });
      toast({
        title: "Success",
        description: "Email deleted",
      });
      setSelectedEmail(null);
    },
  });

  const filteredEmails = emails.filter(email => {
    const matchesSearch = 
      email.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.senderName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.senderEmail?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesAccount = accountFilter === "all" || email.source === accountFilter;
    
    return matchesSearch && matchesAccount;
  });

  const handleEmailClick = (email: Email) => {
    setSelectedEmail(email);
    if (!email.isRead) {
      markAsReadMutation.mutate({ id: email.id, isRead: true });
    }
  };

  const handleReply = () => {
    if (selectedEmail) {
      setReplyMode("reply");
      setComposeTo(selectedEmail.senderEmail);
      setComposeSubject(`Re: ${selectedEmail.subject}`);
      setComposeBody(`\n\nOn ${new Date(selectedEmail.receivedAt).toLocaleString()}, ${selectedEmail.senderName} wrote:\n> ${selectedEmail.preview || ''}`);
      setComposeOpen(true);
    }
  };

  const handleForward = () => {
    if (selectedEmail) {
      setReplyMode("forward");
      setComposeTo("");
      setComposeSubject(`Fwd: ${selectedEmail.subject}`);
      setComposeBody(`\n\n---------- Forwarded message ---------\nFrom: ${selectedEmail.senderName} <${selectedEmail.senderEmail}>\nDate: ${new Date(selectedEmail.receivedAt).toLocaleString()}\nSubject: ${selectedEmail.subject}\n\n${selectedEmail.bodyText || selectedEmail.preview || ''}`);
      setComposeOpen(true);
    }
  };

  const handleCompose = () => {
    setReplyMode(null);
    setComposeTo("");
    setComposeSubject("");
    setComposeBody("");
    setComposeOpen(true);
  };

  const handleSend = () => {
    sendMutation.mutate({
      to: composeTo,
      subject: composeSubject,
      body: composeBody,
      inReplyTo: replyMode === "reply" ? selectedEmail?.messageId : undefined,
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-full">
        <div className="w-96 border-r p-4 space-y-2">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
        <div className="flex-1 p-6">
          <Skeleton className="h-full w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Email List Sidebar */}
      <div className="w-96 border-r flex flex-col">
        <div className="p-3 border-b space-y-2">
          <div className="flex items-center gap-2">
            <Select value={accountFilter} onValueChange={setAccountFilter}>
              <SelectTrigger className="w-full" data-testid="select-account-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Accounts</SelectItem>
                <SelectItem value="gmail">Gmail</SelectItem>
                <SelectItem value="outlook">Outlook</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              variant="outline" 
              size="icon"
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending}
              data-testid="button-sync-emails"
            >
              <RefreshCw className={`h-4 w-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
            </Button>
            <Button 
              size="icon"
              onClick={handleCompose}
              data-testid="button-compose-email"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search emails..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-email-search"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {filteredEmails.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <Mail className="h-12 w-12 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No emails found</p>
              <Button 
                onClick={() => syncMutation.mutate()}
                variant="outline"
                className="mt-4"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Sync Emails
              </Button>
            </div>
          ) : (
            <div className="divide-y">
              {filteredEmails.map((email) => (
                <button
                  key={email.id}
                  onClick={() => handleEmailClick(email)}
                  className={`w-full p-3 text-left hover-elevate active-elevate-2 transition-colors ${
                    selectedEmail?.id === email.id ? 'bg-accent' : ''
                  } ${!email.isRead ? 'font-semibold' : ''}`}
                  data-testid={`email-item-${email.id}`}
                >
                  <div className="flex items-start gap-2">
                    <div className={`h-2 w-2 rounded-full mt-1.5 flex-shrink-0 ${getInitialsColor(email.senderEmail)}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-medium text-sm truncate">{email.senderName || email.senderEmail}</div>
                        {email.isImportant && <Star className="h-3 w-3 fill-current text-amber-500" />}
                      </div>
                      <div className="text-sm truncate mt-0.5">{email.subject || '(no subject)'}</div>
                      <div className="text-xs text-muted-foreground truncate mt-0.5">
                        {email.preview}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {new Date(email.receivedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Email Content */}
      <div className="flex-1 flex flex-col">
        {selectedEmail ? (
          <>
            <div className="p-4 border-b">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xl font-semibold">{selectedEmail.subject || '(no subject)'}</h2>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleReply} data-testid="button-reply">
                    <Reply className="h-4 w-4 mr-2" />
                    Reply
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleForward} data-testid="button-forward">
                    <Forward className="h-4 w-4 mr-2" />
                    Forward
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => markAsImportantMutation.mutate({ 
                      id: selectedEmail.id, 
                      isImportant: !selectedEmail.isImportant 
                    })}
                    data-testid="button-star"
                  >
                    <Star className={`h-4 w-4 ${selectedEmail.isImportant ? 'fill-current text-amber-500' : ''}`} />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => archiveMutation.mutate({ id: selectedEmail.id, isArchived: true })}
                    data-testid="button-archive"
                  >
                    <Archive className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => deleteMutation.mutate(selectedEmail.id)}
                    data-testid="button-delete"
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <div className={`h-8 w-8 rounded-full ${getInitialsColor(selectedEmail.senderEmail)} flex items-center justify-center text-white font-medium text-xs`}>
                    {selectedEmail.senderName?.charAt(0).toUpperCase() || selectedEmail.senderEmail.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-medium">{selectedEmail.senderName || selectedEmail.senderEmail}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(selectedEmail.receivedAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-6">
              <div className="prose max-w-none" data-testid="email-body">
                {selectedEmail.bodyHtml ? (
                  <div dangerouslySetInnerHTML={{ __html: selectedEmail.bodyHtml }} />
                ) : (
                  <pre className="whitespace-pre-wrap font-sans">
                    {selectedEmail.bodyText || selectedEmail.preview || 'No content available'}
                  </pre>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Inbox className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No email selected</h3>
              <p className="text-sm text-muted-foreground">
                Select an email from the list to view its contents
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Compose/Reply Dialog */}
      <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {replyMode === "reply" ? "Reply" : replyMode === "forward" ? "Forward" : "Compose Email"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Input 
                placeholder="To" 
                value={composeTo}
                onChange={(e) => setComposeTo(e.target.value)}
                data-testid="input-compose-to"
              />
            </div>
            <div>
              <Input 
                placeholder="Subject" 
                value={composeSubject}
                onChange={(e) => setComposeSubject(e.target.value)}
                data-testid="input-compose-subject"
              />
            </div>
            <div>
              <Textarea 
                placeholder="Write your message..." 
                value={composeBody}
                onChange={(e) => setComposeBody(e.target.value)}
                rows={12}
                data-testid="input-compose-body"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setComposeOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSend} 
                disabled={sendMutation.isPending || !composeTo || !composeSubject}
                data-testid="button-send-email"
              >
                <Send className="h-4 w-4 mr-2" />
                {sendMutation.isPending ? "Sending..." : "Send"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
