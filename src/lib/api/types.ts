import type { components } from '@/lib/api/schema'

type S = components['schemas']

export type Profile = S['ProfileResponse']
export type Usage = S['UsageRead']
export type Product = S['ProductRead']
export type Competitor = S['CompetitorRead']
export type CompetitorSummary = S['CompetitorSummary']
export type JobStatus = S['JobStatusRead']
export type Job = S['JobRead']
export type Report = S['ReportRead']
export type ReportSummary = S['ReportSummary']
export type Alert = S['AlertRead']
export type AlertSummary = S['AlertSummary']
export type Feedback = S['FeedbackRead']
export type Schedule = S['ScheduleRead']
export type ScheduleUpdate = S['ScheduleUpdate']
export type PageMeta = S['PageMeta']

export type Page<T> = { items: T[]; meta: PageMeta }
