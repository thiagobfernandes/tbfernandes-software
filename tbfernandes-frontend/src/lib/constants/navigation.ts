import {
  BookOpen,
  CalendarClock,
  CalendarDays,
  Briefcase,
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

// One group per product area from the vision doc. Mark a planned module
// with `soon` to show it in the map before it is built.
export const mainNavigation: NavEntry[] = [
  { title: "Visão geral", href: "/", icon: LayoutDashboard },
  { title: "Calendário", href: "/calendar", icon: CalendarDays },
  { title: "Assistente", href: "/assistant", icon: Sparkles },
  {
    title: "Trabalho",
    icon: Briefcase,
    items: [
      { title: "Empresas", href: "/companies", icon: Building2 },
      { title: "Projetos", href: "/projects", icon: FolderKanban },
      { title: "Tarefas", href: "/tasks", icon: ListChecks },
      { title: "Rotinas", href: "/routines", icon: Repeat },
      { title: "Apontamentos", href: "/time-tracking", icon: Timer },
      { title: "Edições", href: "/documents", icon: FilePenLine },
    ],
  },
  {
    title: "Conhecimento",
    icon: BookOpen,
    items: [
      { title: "Notas", href: "/knowledge", icon: FileText },
      { title: "Snippets", href: "/knowledge/snippets", icon: Code2 },
      { title: "Grafo", href: "/knowledge/graph", icon: Network },
      { title: "Métodos", href: "/methods", icon: Workflow },
    ],
  },
  {
    title: "Crescimento",
    icon: Target,
    items: [
      { title: "Metas", href: "/goals", icon: Target },
      { title: "Aprendizado", href: "/learning", icon: GraduationCap },
      { title: "Estudos", href: "/studies", icon: BookOpen },
      {
        title: "Certificações",
        href: "/certifications",
        icon: Medal,
      },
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
    title: "Rede",
    icon: Users,
    items: [
      { title: "Contatos", href: "/contacts", icon: Users },
      { title: "Prospecção", href: "/prospecting", icon: Megaphone },
    ],
  },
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
