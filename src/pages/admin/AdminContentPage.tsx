import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PagesTab } from '@/components/admin/PagesTab';
import { BlogPostsTab } from '@/components/admin/BlogPostsTab';
import { MediaLibraryTab } from '@/components/admin/MediaLibraryTab';
import { PortfolioProjectsTab } from '@/components/admin/PortfolioProjectsTab';
import { InvoicesTab } from '@/components/admin/InvoicesTab';
import { QuotationsTab } from '@/components/admin/QuotationsTab';
import { AccountingTab } from '@/components/admin/AccountingTab';
import { TeamMembersTab } from '@/components/admin/TeamMembersTab';
import { ClientVaultTab } from '@/components/admin/vault/ClientVaultTab';

export default function AdminContentPage() {
  const [activeTab, setActiveTab] = useState('pages');

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Content Management</h1>
            <p className="text-muted-foreground mt-1">
              Edit and manage your website content
            </p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="pages">Pages</TabsTrigger>
            <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
            <TabsTrigger value="blog">Blog Posts</TabsTrigger>
            <TabsTrigger value="media">Media Library</TabsTrigger>
            <TabsTrigger value="team">Team</TabsTrigger>
            <TabsTrigger value="quotations">Quotations</TabsTrigger>
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
            <TabsTrigger value="accounting">Accounting</TabsTrigger>
            <TabsTrigger value="vault">Client Vault</TabsTrigger>
          </TabsList>

          <TabsContent value="pages">
            <PagesTab />
          </TabsContent>

          <TabsContent value="portfolio">
            <PortfolioProjectsTab />
          </TabsContent>

          <TabsContent value="blog">
            <BlogPostsTab />
          </TabsContent>

          <TabsContent value="media">
            <MediaLibraryTab />
          </TabsContent>

          <TabsContent value="team">
            <TeamMembersTab />
          </TabsContent>

          <TabsContent value="quotations">
            <QuotationsTab />
          </TabsContent>

          <TabsContent value="invoices">
            <InvoicesTab />
          </TabsContent>

          <TabsContent value="accounting">
            <AccountingTab
              onViewInvoices={() => setActiveTab('invoices')}
              onViewQuotations={() => setActiveTab('quotations')}
            />
          </TabsContent>

          <TabsContent value="vault">
            <ClientVaultTab />
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
