import { useEffect, useState } from 'react'
import { Badge, Button, Input, LayerCard, Sidebar } from '@cloudflare/kumo'
import { HouseIcon, FileTextIcon, DatabaseIcon, BrainIcon, CloudIcon, ShieldCheckIcon, GearIcon } from '@phosphor-icons/react'
import { ArrowRight, Palette, ShieldCheck, Layers3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { setPageMeta } from '@/lib/seo'

export default function DesignSystem() {
  const [workspace, setWorkspace] = useState('NOVA workspace')
  const [saved, setSaved] = useState(false)
  useEffect(() => { setPageMeta('NOVA Design System | QUBERA', 'Preview of the QUBERA-branded NOVA component system powered by Cloudflare Kumo.') }, [])
  return (
    <Sidebar.Provider defaultOpen side="right" resizable defaultWidth={248} minWidth={208} maxWidth={320} contained className="flex min-h-screen w-full gap-4">
    <main className="min-w-0 flex-1 mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <div id="overview" className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted"><Palette className="size-3.5" /> QUBERA / NOVA UI FOUNDATION</div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">NOVA Design System</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Official Kumo components, adapted with NOVA brand tokens, Arabic-ready layout and the QUBERA visual identity.</p>
        </div>
        <Link to="/settings" className="rounded-lg border border-border px-3 py-2 text-sm text-muted hover:text-fg">Back to settings</Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <LayerCard className="min-w-0">
          <LayerCard.Secondary><span className="flex items-center gap-2"><Layers3 size={16}/> Component library</span></LayerCard.Secondary>
          <LayerCard.Primary><div className="text-2xl font-semibold">Kumo 2.22</div><p className="mt-1 text-sm text-kumo-subtle">React components and Base UI primitives.</p><Badge variant="success" className="mt-3">MIT licensed</Badge></LayerCard.Primary>
        </LayerCard>
        <LayerCard className="min-w-0">
          <LayerCard.Secondary><span className="flex items-center gap-2"><Palette size={16}/> Brand adaptation</span></LayerCard.Secondary>
          <LayerCard.Primary><div className="text-2xl font-semibold">NOVA orange</div><p className="mt-1 text-sm text-kumo-subtle">Original QUBERA tokens over Kumo semantic roles.</p><div className="mt-3 flex gap-2"><span className="size-6 rounded-md bg-[#F38020]"/><span className="size-6 rounded-md bg-[#111F32]"/><span className="size-6 rounded-md bg-[#FFB15A]"/></div></LayerCard.Primary>
        </LayerCard>
        <LayerCard className="min-w-0">
          <LayerCard.Secondary><span className="flex items-center gap-2"><ShieldCheck size={16}/> Source integrity</span></LayerCard.Secondary>
          <LayerCard.Primary><div className="text-2xl font-semibold">Upstream intact</div><p className="mt-1 text-sm text-kumo-subtle">Cloudflare's source and notices remain unmodified.</p><p className="mt-3 text-xs text-kumo-subtle">QUBERA owns the brand layer and product composition.</p></LayerCard.Primary>
        </LayerCard>
      </div>

      <section id="components" className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <LayerCard className="min-w-0">
          <LayerCard.Secondary>Interactive component preview</LayerCard.Secondary>
          <LayerCard.Primary>
            <label className="mb-2 block text-sm font-medium" htmlFor="nova-workspace-name">Workspace name</label>
            <Input id="nova-workspace-name" value={workspace} onChange={(event) => { setWorkspace(event.target.value); setSaved(false) }} placeholder="Enter a workspace name" className="w-full"/>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button variant="primary" onClick={() => setSaved(true)}>Save preview</Button>
              <Button variant="secondary" onClick={() => { setWorkspace('NOVA workspace'); setSaved(false) }}>Reset</Button>
              <Badge variant={saved ? 'success' : 'info'}>{saved ? 'Saved locally in this preview' : 'Preview only'}</Badge>
            </div>
            <p className="mt-3 text-xs text-kumo-subtle">This is a component demonstration; it does not create a cloud resource or write to the database.</p>
          </LayerCard.Primary>
        </LayerCard>
        <LayerCard className="min-w-0">
          <LayerCard.Secondary>Brand color roles</LayerCard.Secondary>
          <LayerCard.Primary>
            <div className="space-y-3 text-sm">
              {[
                ['Primary action', '#F38020'],
                ['Highlight', '#FFB15A'],
                ['Canvas', '#0B1423'],
                ['Surface', '#111F32'],
                ['Border', '#2B3D53'],
              ].map(([label, value]) => <div key={label} className="flex items-center justify-between gap-3"><span className="text-kumo-subtle">{label}</span><span className="flex items-center gap-2 font-mono text-xs"><span className="size-4 rounded border border-kumo-hairline" style={{ background: value }}/>{value}</span></div>)}
            </div>
          </LayerCard.Primary>
        </LayerCard>
      </section>
      <div id="tokens" className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
        <div><div className="font-semibold">Ready for staged rollout</div><p className="mt-1 text-sm text-muted">Adopt Kumo components module by module after the build and visual checks pass.</p></div>
        <a href="https://kumo-ui.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-accent">Kumo documentation <ArrowRight size={15}/></a>
      </div>
    </main>
    <Sidebar className="mt-4 h-[calc(100vh-2rem)] rounded-xl border border-kumo-hairline bg-kumo-base">
      <Sidebar.Header><div className="flex items-center gap-2 px-2 py-3"><span className="grid size-8 place-items-center rounded-lg bg-kumo-tint font-bold text-kumo-brand">N</span><span><span className="block text-sm font-semibold text-kumo-default">NOVA</span><span className="block text-[10px] tracking-widest text-kumo-subtle">BY QUBERA</span></span></div></Sidebar.Header>
      <Sidebar.Content>
        <Sidebar.Group><Sidebar.GroupLabel>المنصة</Sidebar.GroupLabel><Sidebar.Menu>
          <Sidebar.MenuButton icon={HouseIcon} active href="#overview">نظرة عامة</Sidebar.MenuButton>
          <Sidebar.MenuButton icon={GearIcon} href="#components">مكونات الواجهة</Sidebar.MenuButton>
          <Sidebar.MenuButton icon={Palette} href="#tokens">الألوان والهوية</Sidebar.MenuButton>
        </Sidebar.Menu></Sidebar.Group>
        <Sidebar.Group><Sidebar.GroupLabel>منتجات NOVA</Sidebar.GroupLabel><Sidebar.Menu>
          <Sidebar.MenuButton icon={FileTextIcon} href="#components">NOVA FILE</Sidebar.MenuButton>
          <Sidebar.MenuButton icon={DatabaseIcon} href="#components">NOVA DATABASE</Sidebar.MenuButton>
          <Sidebar.MenuButton icon={BrainIcon} href="#components">NOVA AI</Sidebar.MenuButton>
          <Sidebar.MenuButton icon={CloudIcon} href="#components">NOVA CLOUD</Sidebar.MenuButton>
          <Sidebar.MenuButton icon={ShieldCheckIcon} href="#components">NOVA SECURITY</Sidebar.MenuButton>
        </Sidebar.Menu></Sidebar.Group>
      </Sidebar.Content>
      <Sidebar.Footer><Sidebar.Trigger /></Sidebar.Footer>
    </Sidebar>
    </Sidebar.Provider>
  )
}
