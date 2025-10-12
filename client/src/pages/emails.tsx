import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Mail, Inbox, Send, Archive, Search } from "lucide-react";

export default function Emails() {
  const [selectedEmail, setSelectedEmail] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: emails, isLoading } = useQuery<any[]>({
    queryKey: ["/api/emails"],
  });

  const filteredEmails = emails?.filter(email => 
    email.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    email.from?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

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
        <div className="p-3 border-b">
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
            </div>
          ) : (
            <div className="divide-y">
              {filteredEmails.map((email) => (
                <button
                  key={email.id}
                  onClick={() => setSelectedEmail(email)}
                  className={`w-full p-3 text-left hover-elevate active-elevate-2 transition-colors ${
                    selectedEmail?.id === email.id ? 'bg-accent' : ''
                  }`}
                  data-testid={`email-item-${email.id}`}
                >
                  <div className="font-medium text-sm truncate">{email.from || 'Unknown'}</div>
                  <div className="text-sm font-medium truncate mt-1">{email.subject}</div>
                  <div className="text-xs text-muted-foreground truncate mt-1">
                    {email.snippet || email.body?.substring(0, 100)}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {new Date(email.date || email.createdAt).toLocaleDateString()}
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
                <h2 className="text-xl font-semibold">{selectedEmail.subject}</h2>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" data-testid="button-reply">
                    <Send className="h-4 w-4 mr-2" />
                    Reply
                  </Button>
                  <Button variant="outline" size="sm" data-testid="button-archive">
                    <Archive className="h-4 w-4 mr-2" />
                    Archive
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Mail className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <div className="font-medium">{selectedEmail.from}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(selectedEmail.date || selectedEmail.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-6">
              <div className="prose max-w-none" data-testid="email-body">
                {selectedEmail.body || selectedEmail.snippet || 'No content available'}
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
    </div>
  );
}
