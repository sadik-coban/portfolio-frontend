import { carApi } from '@/lib/api';
import type { Filters, Agg, Rows } from '@/app/_site/bi/compute';

export interface BiMeta { meta: Rows['meta']; dict: Rows['dict']; }
export interface BiAggResponse {
    agg: Agg;
    districts: { name: string; n: number; median: number }[];
    damage: { parts: number[]; max: number; typeTotals: number[] };
}

export const carService = {
    getBiMeta: async (): Promise<BiMeta> => {
        const response = await carApi.get('/api/bi/meta');
        return response.data;
    },

    getBiAgg: async (filters: Filters, dmgType: number, province: string | null): Promise<BiAggResponse> => {
        const params = new URLSearchParams();
        ([['brand', filters.brand], ['series', filters.series], ['fuel', filters.fuel],
          ['seg', filters.seg], ['damage', filters.damage]] as const)
            .forEach(([k, v]) => { if (v >= 0) params.set(k, String(v)); });
        ([['yearMin', filters.yearMin], ['yearMax', filters.yearMax],
          ['priceMin', filters.priceMin], ['priceMax', filters.priceMax],
          ['kmMin', filters.kmMin], ['kmMax', filters.kmMax]] as const)
            .forEach(([k, v]) => { if (v != null) params.set(k, String(v)); });
        params.set('dmgType', String(dmgType));
        if (province) params.set('province', province);
        const response = await carApi.get(`/api/bi/agg?${params.toString()}`);
        return response.data as BiAggResponse;
    },

    predictBest: async (input: Record<string, any>) => {
        const response = await carApi.post('/api/predict', input);
        return response.data;
    },
};
