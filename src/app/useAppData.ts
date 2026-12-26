import type { Dispatch, SetStateAction } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useTrial } from '../features/trial/context';
import type { Project, Stock, TokenInfo } from '../../shared/domain';
import type { useAppSession } from '../features/auth/useAppSession';
import type { MemoryResponse } from '../features/memory/types';
import type { ProjectSettings } from '../features/projects/ProjectForm';
import { applicationError } from '../i18n/i18n';
import { api, ApiError, send } from '../lib/api';
import { pollWhileVisible } from '../lib/polling';
import type { useAppNavigation } from './useAppNavigation';
type Options = {
  session: ReturnType<typeof useAppSession>;
  navigation: ReturnType<typeof useAppNavigation>;
  filters: {
    search: string;
    stockSource: string;
    page: number;
    pageSize: number;
    setPage: Dispatch<SetStateAction<number>>;
  };
  setError: Dispatch<SetStateAction<string>>;
};
export function useAppData({ session, navigation, filters, setError }: Options) {
  const { user, setUser } = session;
  const trial = useTrial();
  // 未認証になった画面の本人指定や設定を次のアカウント選択へ持ち越さない。
  function sessionExpired() {
    setUser(undefined);
    window.location.replace('/');
  }
  const {
    route,
    listProjectId,
    libraryProjectId,
    navigate,
    filterProject,
    openStock,
    setOpenedStock,
    setStockError,
  } = navigation;
  const { search, stockSource, page, pageSize, setPage } = filters;
  const [projects, setProjects] = useState<Project[]>([]);
  const projectMutationVersion = useRef(0);

  const [stocks, setStocks] = useState<Stock[]>([]);

  const [savingStockFavorites, setSavingStockFavorites] = useState<string[]>([]);

  const stockMutationVersion = useRef(0);

  const [memoryResponse, setMemoryResponse] = useState<MemoryResponse>({
    memory: null,
    pending: false,
    error: null,
  });

  const [tokens, setTokens] = useState<TokenInfo[]>([]);

  const [total, setTotal] = useState(0);

  const [refresh, setRefresh] = useState(0);

  const [loading, setLoading] = useState(true);

  const reload = () => setRefresh((value) => value + 1);

  const applyProjectSettings = (id: string, settings: ProjectSettings | { archived: boolean }) => {
    projectMutationVersion.current++;
    setProjects((current) =>
      current.map((project) => (project.id === id ? { ...project, ...settings } : project)),
    );
  };

  useEffect(() => {
    if (!trial && !user?.onboarding_completed_at) return;
    const controller = new AbortController();
    const showStockList = route.view === 'stocks';
    const showMemory = showStockList || route.view === 'memory';
    setLoading(true);
    const params = new URLSearchParams({
      q: search,
      source: stockSource === 'favorites' ? 'all' : stockSource,
      page: String(page),
      limit: String(pageSize),
    });
    if (stockSource === 'favorites') params.set('favorite', 'true');
    if (listProjectId) params.set('project_id', listProjectId);
    const load = async () => {
      const version = stockMutationVersion.current;
      const projectVersion = projectMutationVersion.current;
      try {
        const options = { signal: controller.signal };
        const [projectData, stockData, memoryData, tokenData] = await Promise.all([
          trial
            ? trial.projects()
            : api<{ projects: Project[] }>(
                '/api/v1/projects?include_reflections=true&include_archived=true',
                options,
              ),
          showStockList
            ? trial
              ? trial.stocks(params)
              : api<{ stocks: Stock[]; total: number }>(`/api/v1/stocks?${params}`, options)
            : undefined,
          showMemory && !trial
            ? api<MemoryResponse>(
                `/api/v1/memory${route.projectId ? `?project_id=${encodeURIComponent(route.projectId)}` : ''}`,
                options,
              )
            : undefined,
          route.view === 'shortcuts' && !trial
            ? api<{ tokens: TokenInfo[] }>('/api/v1/tokens', options)
            : undefined,
        ]);
        if (controller.signal.aborted) return;
        if (projectVersion === projectMutationVersion.current) {
          setProjects(projectData.projects);
          const scope = route.projectId ?? listProjectId;
          if (
            scope &&
            !projectData.projects.some(
              (project) => project.id === scope && (route.projectId || !project.archived),
            )
          ) {
            if (route.projectId) navigate('stocks');
            else if (scope === libraryProjectId) filterProject(null);
          }
        }
        if (stockData && version === stockMutationVersion.current) {
          setStocks(stockData.stocks);
          setTotal(stockData.total);
          const lastPage = Math.max(1, Math.ceil(stockData.total / pageSize));
          if (page > lastPage) setPage(lastPage);
        }
        if (memoryData) setMemoryResponse(memoryData);
        setTokens(tokenData?.tokens ?? []);
        setError('');
        return (
          Boolean(memoryData?.pending) ||
          Boolean(
            stockData?.stocks.some(
              (stock) => stock.status !== 'ready' && stock.status !== 'failed',
            ),
          )
        );
      } catch (e) {
        if (controller.signal.aborted) return;
        if ((e as ApiError).status === 401) sessionExpired();
        else if ((e as ApiError).status === 404 && route.projectId) navigate('stocks');
        else if ((e as ApiError).status === 404 && libraryProjectId) filterProject(null);
        else setError(applicationError((e as Error).message));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    const stop = pollWhileVisible(load);
    return () => {
      controller.abort();
      stop();
    };
  }, [
    user,
    route.view,
    route.projectId,
    listProjectId,
    libraryProjectId,
    search,
    stockSource,
    page,
    pageSize,
    refresh,
  ]);

  useEffect(() => {
    if ((!trial && !user?.onboarding_completed_at) || route.view !== 'stock' || !route.detailId)
      return;
    const controller = new AbortController();
    const { detailId } = route;
    const load = async () => {
      const version = stockMutationVersion.current;
      try {
        const { stock } = trial
          ? trial.stock(detailId)
          : await api<{ stock: Stock }>(`/api/v1/stocks/${encodeURIComponent(detailId)}`, {
              signal: controller.signal,
            });
        if (!controller.signal.aborted && version === stockMutationVersion.current) {
          setOpenedStock(stock);
          setStockError('');
        }
        return stock.status !== 'ready' && stock.status !== 'failed';
      } catch (error) {
        if (!controller.signal.aborted) {
          if ((error as ApiError).status === 401) sessionExpired();
          if ([403, 404].includes((error as ApiError).status)) setOpenedStock(null);
          setStockError(applicationError((error as Error).message));
        }
      }
    };
    const stop = pollWhileVisible(load);
    return () => {
      controller.abort();
      stop();
    };
  }, [user, route.view, route.detailId, refresh]);

  const toggleStockFavorite = async (stock: Stock) => {
    stockMutationVersion.current += 1;
    setSavingStockFavorites((ids) => [...ids, stock.id]);
    setError('');
    try {
      const result = trial
        ? trial.updateStock(stock.id, { is_favorite: stock.is_favorite ? 0 : 1 })
        : await send<Pick<Stock, 'id' | 'is_favorite'>>(
            `/api/v1/stocks/${encodeURIComponent(stock.id)}/favorite`,
            { is_favorite: !stock.is_favorite },
            'PATCH',
          );
      setStocks((items) =>
        items.map((item) =>
          item.id === result.id ? { ...item, is_favorite: result.is_favorite } : item,
        ),
      );
      setOpenedStock((current) =>
        current?.id === result.id ? { ...current, is_favorite: result.is_favorite } : current,
      );
    } finally {
      stockMutationVersion.current += 1;
      setSavingStockFavorites((ids) => ids.filter((id) => id !== stock.id));
      reload();
    }
  };

  const renameStock = async (stock: Stock, title: string) => {
    stockMutationVersion.current += 1;
    try {
      const result = trial
        ? trial.updateStock(stock.id, { title })
        : await send<Pick<Stock, 'id' | 'title'>>(
            `/api/v1/stocks/${encodeURIComponent(stock.id)}/title`,
            { title },
            'PATCH',
          );
      setStocks((items) =>
        items.map((item) => (item.id === result.id ? { ...item, title: result.title } : item)),
      );
      setOpenedStock((current) =>
        current?.id === result.id ? { ...current, title: result.title } : current,
      );
    } finally {
      stockMutationVersion.current += 1;
      reload();
    }
  };

  const evidence = async (articleId: string) => {
    if (trial) return;
    try {
      const { stock } = await api<{
        stock: Stock;
      }>(`/api/v1/articles/${encodeURIComponent(articleId)}`);
      openStock(stock);
    } catch (e) {
      setError(applicationError((e as Error).message));
    }
  };
  return {
    refresh,
    projects,
    applyProjectSettings,
    stocks,
    savingStockFavorites,
    memoryResponse,
    tokens,
    total,
    loading,
    reload,
    toggleStockFavorite,
    renameStock,
    evidence,
  };
}
