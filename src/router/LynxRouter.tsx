import {
  Children,
  type ReactElement,
  type ReactNode,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from '@lynx-js/react';

export interface RouterLocation {
  pathname: string;
}

export interface NavigateOptions {
  replace?: boolean;
}

export type NavigateFn = (to: string, options?: NavigateOptions) => void;

interface RouterContextValue {
  pathname: string;
  navigate: NavigateFn;
}

const RouterContext = createContext<RouterContextValue | null>(null);

function normalizePath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed || trimmed === '/') return '/';
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withSlash.length > 1 && withSlash.endsWith('/')
    ? withSlash.slice(0, -1)
    : withSlash;
}

export interface MemoryRouterProps {
  initialEntries?: string[];
  children: ReactNode;
}

export function MemoryRouter({
  initialEntries = ['/'],
  children,
}: MemoryRouterProps) {
  const [history, setHistory] = useState<string[]>(() => {
    const start = initialEntries[initialEntries.length - 1] ?? '/';
    return [normalizePath(start)];
  });

  const pathname = history[history.length - 1] ?? '/';

  const navigate = useCallback<NavigateFn>((to, options) => {
    const next = normalizePath(to);
    setHistory((prev) => {
      if (options?.replace) {
        return [...prev.slice(0, -1), next];
      }
      if (prev[prev.length - 1] === next) {
        return prev;
      }
      // Cap in-memory history depth to avoid unbounded growth
      const nextStack = [...prev, next];
      return nextStack.length > 50 ? nextStack.slice(-50) : nextStack;
    });
  }, []);

  const value = useMemo(
    () => ({ pathname, navigate }),
    [pathname, navigate],
  );

  return (
    <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
  );
}

export function useLocation(): RouterLocation {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useLocation must be used within a MemoryRouter');
  }
  return { pathname: ctx.pathname };
}

export function useNavigate(): NavigateFn {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useNavigate must be used within a MemoryRouter');
  }
  return ctx.navigate;
}

export interface RouteProps {
  path: string;
  element: ReactNode;
}

export function Route(_props: RouteProps): ReactElement | null {
  return null;
}

export function Routes({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  let exactMatch: ReactNode = null;
  let fallbackMatch: ReactNode = null;

  Children.forEach(children, (child) => {
    if (!isValidElement<RouteProps>(child)) return;
    const routePath = child.props.path;
    if (routePath === '*') {
      fallbackMatch = child.props.element;
    } else if (normalizePath(routePath) === pathname) {
      exactMatch = child.props.element;
    }
  });

  return <>{exactMatch ?? fallbackMatch}</>;
}

export function Navigate({
  to,
  replace = false,
}: {
  to: string;
  replace?: boolean;
}) {
  const navigate = useNavigate();

  useEffect(() => {
    navigate(to, { replace });
  }, [navigate, to, replace]);

  return null;
}
