import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';

/**
 * Generic data fetching hook
 */
export const useFetch = (apiFunc, params = {}, deps = []) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiFunc(params);
      setData(res.data.data);
      if (res.data.pagination) setPagination(res.data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, deps);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, pagination, refetch: fetch };
};

/**
 * Form submission hook
 */
export const useSubmit = (apiFunc, options = {}) => {
  const [loading, setLoading] = useState(false);

  const submit = async (data) => {
    try {
      setLoading(true);
      const res = await apiFunc(data);
      if (options.successMessage) toast.success(options.successMessage);
      if (options.onSuccess) options.onSuccess(res.data);
      return res.data;
    } catch (err) {
      const message = err.response?.data?.message || 'Something went wrong';
      toast.error(message);
      if (options.onError) options.onError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { submit, loading };
};

/**
 * Pagination hook
 */
export const usePagination = (initialPage = 1, initialLimit = 10) => {
  const [page, setPage] = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);

  const goToPage = (p) => setPage(p);
  const nextPage = () => setPage(p => p + 1);
  const prevPage = () => setPage(p => Math.max(1, p - 1));

  return { page, limit, setPage, setLimit, goToPage, nextPage, prevPage };
};

/**
 * Search with debounce hook
 */
export const useSearch = (delay = 500) => {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), delay);
    return () => clearTimeout(timer);
  }, [search, delay]);

  return { search, setSearch, debouncedSearch };
};
