// FROZEN CONTRACT for the Backblaze case study. Mirrors, field for field, the six JSON files that
// backblazestoragedata/scripts/export_site_json.py writes to public/backblaze/data/. The files are
// copied by `export_site_json.py --sync-to`; nothing here is typed by hand from memory, and no
// number lives in this module. If the export changes shape, change this file first.

export type Lang = 'en' | 'tr';

/** Props of every chart component (C1..C6) and of TopKExplorer. */
export interface ChartProps {
    lang: Lang;
}

export type Bi = { tr: string; en: string };

/** Every file is `{ meta, rows }`. `meta.json` carries its single object as `rows[0]`. */
export interface Envelope<Row> {
    meta: {
        source: string[];
        sha256: Record<string, string>;
        generated_at: string;
    };
    rows: Row[];
}

// ----------------------------------------------------------------------------------------------
// ASCII ids
// ----------------------------------------------------------------------------------------------

/** Fold 5 ranking / operating-point models (model_eval.json). */
export type EvalModelId = 'r0_level' | 'r0_trend' | 'r1_logreg' | 'r2_lgbm';
/** Replay scorers (topk_explorer.json), in explorer order. */
export type ScorerId = 'r2_retrained' | 'r2_static' | 'r0_composite';
/** Walk-forward families (backtest_folds.json). Shares ids with ScorerId. */
export type BacktestModelId = 'r2_static' | 'r2_retrained';
export type ModelId = EvalModelId | ScorerId;

export type OpId =
    | 'rule_any_critical'
    | 'rule_trend_7d'
    | 'match_r0_level'
    | 'match_r0_trend'
    | 'budget_50'
    | 'budget_100'
    | 'budget_350'
    | 'budget_1000';
export type VariantId = 'raw_sampled' | 'prior_corrected' | 'prior_isotonic';
export type WindowId = 'all' | 'fold1' | 'fold2' | 'fold3' | 'fold4' | 'fold5';
export type GroupId = 'failed' | 'control';
export type BrandId = 'hgst' | 'seagate' | 'toshiba' | 'western_digital' | 'all';
export type LabelStatus = 'final' | 'pending';
export type EvalSection = 'ranking' | 'operating_points' | 'calibration';

// ----------------------------------------------------------------------------------------------
// fleet_monthly.json — 18 rows
// ----------------------------------------------------------------------------------------------

export interface FleetMonthlyRow {
    /** `YYYY-MM` */
    month: string;
    drive_days: number;
    failures: number;
    /** Annualised failure rate in percent, with its Poisson 95% interval. */
    afr: number;
    afr_lo: number;
    afr_hi: number;
    failures_expected_mix: number;
    failure_oe: number;
    failure_oe_lo: number;
    failure_oe_hi: number;
    /** Fraction 0–1. */
    share_ge20tb: number;
    label_status: LabelStatus;
}

// ----------------------------------------------------------------------------------------------
// smart_signal.json — 182 trajectory rows + 5 flag rows
// ----------------------------------------------------------------------------------------------

export interface SmartTrajectoryRow {
    kind: 'trajectory';
    grp: GroupId;
    /** −90 .. 0 */
    days_before: number;
    n: number;
    n_pos: number;
    /** Fraction 0–1 (= n_pos / n). */
    share_pos: number;
}

export interface SmartFlagRow {
    kind: 'flag';
    brand_id: BrandId;
    brand: string;
    failures: number;
    failures_with_signal: number;
    failures_with_signal_ever: number;
}

export type SmartSignalRow = SmartTrajectoryRow | SmartFlagRow;

// ----------------------------------------------------------------------------------------------
// model_eval.json — 4 ranking + 14 operating_points + 3 calibration rows (Fold 5 test window)
// Values are copied verbatim from models/v1/metrics.json; `*_pct` fields are already percentages.
// ----------------------------------------------------------------------------------------------

export interface RankingRow {
    section: 'ranking';
    model_id: EvalModelId;
    /** Source label (Turkish). For display use `meta.labels.model_id`. */
    model: string;
    pr_auc_pop: number;
    pr_auc_over_base: number;
    roc_auc: number;
}

export interface OperatingPointRow {
    section: 'operating_points';
    model_id: EvalModelId;
    op_id: OpId;
    model: string;
    operating_point: string;
    alarm_rate_pct: number;
    approx_alarms_per_day: number;
    precision_pct: number;
    row_recall_pct: number;
    disk_recall_pct: number;
    lift: number;
    median_lead_days: number;
}

export interface CalibrationRow {
    section: 'calibration';
    variant_id: VariantId;
    variant: string;
    brier: number;
    brier_skill: number;
    ece_log: number;
    mean_pred_pct: number;
    observed_rate_pct: number;
    pred_obs_ratio: number;
}

export type ModelEvalRow = RankingRow | OperatingPointRow | CalibrationRow;

// ----------------------------------------------------------------------------------------------
// backtest_folds.json — 10 rows (2 families × 5 folds)
// ----------------------------------------------------------------------------------------------

export interface BacktestFoldRow {
    model_id: BacktestModelId;
    model: string;
    /** 1..5 */
    fold: number;
    /** `YYYY-MM-DD` */
    train_end: string;
    test_start: string;
    test_end: string;
    base_rate: number;
    pr_auc: number;
    pr_auc_ci_lo: number;
    pr_auc_ci_hi: number;
    pred_obs_iso: number;
    /** null on every `r2_static` row. */
    delta_pr_auc_vs_static: number | null;
    delta_ci_lo: number | null;
    delta_ci_hi: number | null;
}

// ----------------------------------------------------------------------------------------------
// topk_explorer.json — 54 rows (3 scorers × 3 K × 6 windows)
// The `all` window is its own row: fold rows do NOT add up to it (boundary events are counted
// in both neighbouring windows). Never derive a total from the folds.
// ----------------------------------------------------------------------------------------------

export interface TopKRow {
    model_id: ScorerId;
    model: string;
    window: WindowId;
    /** null when window === 'all'. */
    fold: number | null;
    k: number;
    n_days: number;
    n_events: number;
    caught: number;
    /** Fractions 0–1, rounded to 4 decimals in the export. */
    disk_recall: number;
    alarm_precision: number;
    alarm_lift: number;
    base_rate: number;
    median_lead_days: number;
    fa_disks_per_month: number;
    n_episodes: number;
    tp_episodes: number;
    fp_episodes: number;
    ticket_precision: number;
    break_even_ratio: number;
    net_savings_r5: number;
    net_savings_r10: number;
    net_savings_r20: number;
}

// ----------------------------------------------------------------------------------------------
// meta.json — one object
// ----------------------------------------------------------------------------------------------

export interface MetaScope {
    raw_rows: number;
    min_date: string;
    max_date: string;
    n_days: number;
    n_months: number;
    data_hdd_drive_days: number;
    data_hdd_raw_models: number;
    data_hdd_models: number;
    data_hdd_brands: number;
    failures: number;
    failed_drives: number;
    boot_rows: number;
    boot_ssd_rows: number;
    boot_hdd_rows: number;
    boot_models: number;
    boot_failures: number;
    canonical_models_total: number;
    datacenters: number;
    data_hdd_vaults: number;
    data_hdd_pods: number;
    all_drives_vaults: number;
    all_drives_pods: number;
    failures_dec_2025: number;
    failures_apr_2026: number;
    age_unreliable_models: string[];
    model_alias: { raw: string; canonical: string };
    reportable_min_drive_days: number;
    reportable_min_drives_end: number;
    critical_smart_ids: number[];
    n_marts: number;
    contract_version: string;
}

export interface MetaPanel {
    rows: number;
    positive_rows: number;
    positive_disks: number;
    population_drive_days: number;
}

export type SplitSliceId = 'inner_fit' | 'valid' | 'train' | 'test';

export interface SplitSlice {
    label_tr: string;
    start: string;
    end: string;
    panel_rows: number;
    positive_rows: number;
    positive_disks: number;
    weighted_drive_days: number;
    base_rate_pct: number;
}

export interface MetaSplit {
    showcase: {
        fold: number;
        warmup_start: string;
        inner_fit_end: string;
        valid_start: string;
        valid_end: string;
        train_end: string;
        test_start: string;
        test_end: string;
        embargo_days: number;
        label_cutoff: string;
    };
    showcase_test: { n_days: number; base_rate: number };
    slices: Record<SplitSliceId, SplitSlice>;
}

export interface MetaFinalModel {
    train_rows: number;
    train_positive_rows: number;
    train_start: string;
    train_end: string;
    calibrator_rows: number;
    best_rounds: number;
}

export interface MetaExplorer {
    /** The only K values the replay was run at. The slider has exactly these stops. */
    k_stops: number[];
    k_default: number;
    r_min: number;
    r_max: number;
    r_default: number;
    /** r values for which `net_savings_r*` columns exist. */
    r_saved: number[];
    c_fp: number;
    model_ids: ScorerId[];
    model_default: ScorerId;
    windows: WindowId[];
    window_default: WindowId;
}

export interface MetaDerived {
    fleet_afr: number;
    fleet_afr_lo: number;
    fleet_afr_hi: number;
    drive_days_per_failure: number;
    boot_share: number;
    duplicate_failure_rows: number;
    failures_with_signal_ever: number;
    silent_failure_rows: number;
    silent_failure_share: number;
    signal_ever_share: number;
    fail_day_signal_n: number;
    fail_day_signal_n_pos: number;
    fail_day_signal_share: number;
    partial_day: string;
    partial_day_drives: number;
    median_daily_drives: number;
    oe_ci_excludes_one_months: number;
    /** `YYYY-MM` — the two months labelled on C1. */
    oe_extreme_months: string[];
    n_folds: number;
    pr_auc_static_mean: number;
    pr_auc_static_min: number;
    pr_auc_static_max: number;
    pr_auc_retrained_mean: number;
    pr_auc_retrained_min: number;
    pr_auc_retrained_max: number;
    pr_auc_r2_over_r0_level: number;
    retrain_folds_compared: number;
    retrain_folds_won: number;
    retrain_won_folds: number[];
    retrain_lost_folds: number[];
    retrain_loss_fold: number;
    retrain_loss_fold_valid_month: string;
    retrain_loss_fold_best_rounds: number;
    retrain_delta_mean: number;
    static_best_rounds: number;
    fold_best_rounds_retrained: number[];
    fold_best_rounds_static: number[];
    /** Embargo actually observed per fold, index 0 = fold 1. */
    fold_gap_days: number[];
    fold_gap_days_min: number;
    fold_gap_days_max: number;
    pred_obs_iso_retrained_min: number;
    pred_obs_iso_retrained_max: number;
    p_at_100_mean_retrained: number;
    p_at_100_mean_static: number;
    p_at_100_mean_r0: number;
    p_at_100_months: number;
    alarm_load_ratio_top100_max: number;
    alarm_load_ratio_top100_max_month: string;
    large_capacity_tb: number;
    share_ge20tb_first: number;
    share_ge20tb_first_month: string;
    share_ge20tb_last: number;
    share_ge20tb_last_month: string;
    neg_weight: number;
    fold_events_sum: number;
}

/** Class-B numbers (saved notebook output / reference doc), each with where it was read from. */
export interface NotebookValue {
    value: number;
    source: string;
}

export interface MetaKpi {
    id: string;
    /** A single `{{…}}` token. */
    token: string;
    /** May itself contain tokens. */
    label: Bi;
}

export interface MetaLabels {
    model_id: Record<ModelId, Bi>;
    op_id: Record<OpId, Bi>;
    variant_id: Record<VariantId, Bi>;
    window: Record<WindowId, Bi>;
    grp: Record<GroupId, Bi>;
    brand_id: Record<BrandId, Bi>;
    label_status: Record<LabelStatus, Bi>;
    section: Record<EvalSection, Bi>;
}

export interface MetaRow {
    scope: MetaScope;
    panel: MetaPanel;
    split: MetaSplit;
    final_model: MetaFinalModel;
    label: { horizon_days: number; neg_sample_rate: number };
    explorer: MetaExplorer;
    derived: MetaDerived;
    notebook_b: Record<string, NotebookValue>;
    kpis: MetaKpi[];
    labels: MetaLabels;
}

// ----------------------------------------------------------------------------------------------
// File registry
// ----------------------------------------------------------------------------------------------

export interface BackblazeRows {
    meta: MetaRow;
    fleet_monthly: FleetMonthlyRow;
    smart_signal: SmartSignalRow;
    model_eval: ModelEvalRow;
    backtest_folds: BacktestFoldRow;
    topk_explorer: TopKRow;
}

export type BackblazeFileName = keyof BackblazeRows;

export type BackblazeFiles = { [K in BackblazeFileName]: Envelope<BackblazeRows[K]> };

/** Also the set of legal token prefixes and the legal prefixes of every `data-src`. */
export const BACKBLAZE_FILES = [
    'meta',
    'fleet_monthly',
    'smart_signal',
    'model_eval',
    'backtest_folds',
    'topk_explorer',
] as const satisfies readonly BackblazeFileName[];

/** Same-origin static path of one file. The only URL the client components ever fetch. */
export const backblazeDataUrl = (name: BackblazeFileName): string => `/backblaze/data/${name}.json`;

// ----------------------------------------------------------------------------------------------
// Template slots — `<!-- slot:NAME -->`, one per line, in this order in both templates
// ----------------------------------------------------------------------------------------------

export const SLOT_NAMES = ['kpis', 'c1', 'c2', 'timeline', 'c3', 'c4', 'c5', 'explorer', 'c6'] as const;
export type SlotName = (typeof SLOT_NAMES)[number];
export type ChartSlot = 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6';

// ----------------------------------------------------------------------------------------------
// Explorer DOM contract (TopKExplorer renders it, e2e/backblaze.spec.ts reads it)
// ----------------------------------------------------------------------------------------------

/** The eight metrics, in display order. Each value element carries `data-bb-metric={id}`. */
export const EXPLORER_METRICS = [
    'precision',
    'recall',
    'lift',
    'lead',
    'fa_disks',
    'net',
    'r_star',
    'missed',
] as const;
export type ExplorerMetricId = (typeof EXPLORER_METRICS)[number];

/** Look up a bilingual label from `meta.labels`. */
export function labelOf<G extends keyof MetaLabels>(
    meta: MetaRow,
    group: G,
    id: keyof MetaLabels[G],
    lang: Lang,
): string {
    return (meta.labels[group][id] as Bi)[lang];
}
