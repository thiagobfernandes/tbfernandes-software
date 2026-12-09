import {
  BookOpen,
  CalendarClock,
  CalendarDays,
  Building2,
  Code2,
  CreditCard,
  FilePenLine,
  FileText,
  FlaskConical,
  FolderKanban,
  Gauge,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  Medal,
  Network,
  PiggyBank,
  Receipt,
  Repeat,
  Settings,
  ShoppingCart,
  Sparkles,
  TableProperties,
  Target,
  Timer,
  Users,
  Wallet,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Planned module that is not built yet: shown, but not navigable. */
  soon?: boolean;
};

export type NavGroup = {
  title: string;
  icon: LucideIcon;
  items: NavItem[];
};

export type NavEntry = NavItem | NavGroup;

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return "items" in entry;
}

// One sidebar row per area. A group is a single row that opens its first
// page; its pages become tabs at the top of the screen (SectionTabs).
// Mark a planned module with `soon` to show it before it is built.
export const mainNavigation: NavEntry[] = [
  { title: "Visão geral", href: "/", icon: LayoutDashboard },
  {
    title: "Tarefas",
    icon: ListChecks,
    items: [
      { title: "Tarefas", href: "/tasks", icon: ListChecks },
      { title: "Rotinas", href: "/routines", icon: Repeat },
      { title: "Apontamentos", href: "/time-tracking", icon: Timer },
    ],
  },
  { title: "Calendário", href: "/calendar", icon: CalendarDays },
  {
    title: "Projetos",
    icon: FolderKanban,
    items: [
      { title: "Projetos", href: "/projects", icon: FolderKanban },
      { title: "Empresas", href: "/companies", icon: Building2 },
    ],
  },
  {
    title: "Estudos",
    icon: BookOpen,
    items: [
      { title: "Estudos", href: "/studies", icon: BookOpen },
      { title: "Aprendizado", href: "/learning", icon: GraduationCap },
      { title: "Metas", href: "/goals", icon: Target },
      { title: "Certificações", href: "/certifications", icon: Medal },
    ],
  },
  {
    title: "Finanças",
    icon: Wallet,
    items: [
      { title: "Planejamento", href: "/finance/planning", icon: Gauge },
      {
        title: "Próximos meses",
        href: "/finance/projection",
        icon: TableProperties,
      },
      { title: "Simulador", href: "/finance/simulator", icon: FlaskConical },
      {
        title: "Compromissos",
        href: "/finance/commitments",
        icon: CalendarClock,
      },
      { title: "Cartões", href: "/finance/cards", icon: CreditCard },
      {
        title: "Reservas e metas",
        href: "/finance/reserves",
        icon: PiggyBank,
      },
      { title: "Fluxo de caixa", href: "/finance", icon: Wallet },
      { title: "Gastos", href: "/finance/expenses", icon: Receipt },
      {
        title: "Compras planejadas",
        href: "/finance/purchases",
        icon: ShoppingCart,
      },
      {
        title: "Contas conectadas",
        href: "/finance/connections",
        icon: Landmark,
      },
    ],
  },
  {
    title: "Notas",
    icon: FileText,
    items: [
      { title: "Notas", href: "/knowledge", icon: FileText },
      { title: "Snippets", href: "/knowledge/snippets", icon: Code2 },
      { title: "Grafo", href: "/knowledge/graph", icon: Network },
      { title: "Métodos", href: "/methods", icon: Workflow },
      { title: "Edições", href: "/documents", icon: FilePenLine },
    ],
  },
  {
    title: "Rede",
    icon: Users,
    items: [
      { title: "Contatos", href: "/contacts", icon: Users },
      { title: "Prospecção", href: "/prospecting", icon: Megaphone },
    ],
  },
  { title: "Assistente", href: "/assistant", icon: Sparkles },
];

export const secondaryNavigation: NavItem[] = [
  { title: "Configurações", href: "/settings", icon: Settings },
];

type NavMatch = { item: NavItem; group?: NavGroup };

const allNavMatches: NavMatch[] = [
  ...mainNavigation.flatMap((entry) =>
    isNavGroup(entry)
      ? entry.items.map((item) => ({ item, group: entry }))
      : [{ item: entry }],
  ),
  ...secondaryNavigation.map((item) => ({ item })),
].filter(({ item }) => !item.soon);

function matches(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The most specific navigation item for a path ("/knowledge/graph" beats "/knowledge"). */
export function findActiveNav(pathname: string): NavMatch | undefined {
  return allNavMatches
    .filter(({ item }) => matches(pathname, item.href))
    .sort((a, b) => b.item.href.length - a.item.href.length)[0];
}
