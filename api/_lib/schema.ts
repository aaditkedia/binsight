import { pgTable, text, timestamp, integer, real, jsonb, boolean, serial, index } from 'drizzle-orm/pg-core';

export const sites = pgTable('sites', {
  id: text('id').primaryKey(), slug: text('slug').notNull().unique(), name: text('name').notNull(), org: text('org').notNull().default(''),
  pack: text('pack').notNull().default('us'), adminKey: text('admin_key').notNull(), isDemo: boolean('is_demo').notNull().default(false),
  feePerTon: real('fee_per_ton').notNull().default(75), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
export const bins = pgTable('bins', {
  id: text('id').primaryKey(), siteId: text('site_id').notNull().references(() => sites.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull().unique(), label: text('label').notNull(), stream: text('stream').notNull(), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
export const scans = pgTable('scans', {
  id: serial('id').primaryKey(), siteId: text('site_id').notNull().references(() => sites.id, { onDelete: 'cascade' }), binId: text('bin_id'),
  itemKey: text('item_key').notNull(), stream: text('stream').notNull(), binStream: text('bin_stream'), caught: boolean('caught').notNull().default(false),
  confidence: real('confidence').notNull().default(0), corrected: boolean('corrected').notNull().default(false), modelTop: text('model_top'),
  source: text('source').notNull().default('camera'), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('scans_site_idx').on(t.siteId, t.createdAt)]);
export const audits = pgTable('audits', {
  id: serial('id').primaryKey(), siteId: text('site_id').notNull().references(() => sites.id, { onDelete: 'cascade' }), binId: text('bin_id').notNull(),
  items: jsonb('items').$type<Record<string, number>>().notNull(), totalItems: integer('total_items').notNull(), contaminants: integer('contaminants').notNull(),
  totalKg: real('total_kg').notNull(), contaminantKg: real('contaminant_kg').notNull(), auditor: text('auditor').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('audits_site_idx').on(t.siteId, t.createdAt)]);
export const interventions = pgTable('interventions', {
  id: serial('id').primaryKey(), siteId: text('site_id').notNull().references(() => sites.id, { onDelete: 'cascade' }), binId: text('bin_id'),
  kind: text('kind').notNull(), note: text('note').notNull().default(''), targets: jsonb('targets').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
