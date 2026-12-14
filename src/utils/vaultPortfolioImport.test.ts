import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapPortfolioProject, planPortfolioImport } from './vaultPortfolioImport';

const field = (d: any, service: string, label: string) =>
  d.credentials.find((c: any) => c.service === service)?.fields.find((f: any) => f.label === label);

test('GitHub link goes into the code storage entry and netlify.app becomes Netlify hosting', () => {
  const d = mapPortfolioProject({ title: 'GPS Community Bond', live_url: 'https://walktracking.netlify.app/', github_url: 'https://github.com/Tali1911/Prayerwalk_Tracker', technologies: ['React', 'Supabase'] });
  assert.equal(field(d, 'GitHub', 'Repository link').value, 'https://github.com/Tali1911/Prayerwalk_Tracker');
  assert.equal(field(d, 'Netlify', 'Site / server name').value, 'walktracking.netlify.app');
  assert.equal(d.project.live_url, 'https://walktracking.netlify.app/');
});

test('Supabase, Paystack and Resend are detected from the technology list', () => {
  const d = mapPortfolioProject({ title: 'Church', live_url: 'https://stg.tot.co.ke', github_url: '', technologies: ['Supabase Auth', 'Paystack (Cards + M-Pesa)', 'Resend (transactional)'] });
  assert.deepEqual(d.credentials.map((c) => c.service), ['GitHub', 'Hosting', 'Supabase', 'Paystack', 'Resend']);
});

test('a website stored in the GitHub field becomes the live link', () => {
  const d = mapPortfolioProject({ title: 'NafarroSolutions', live_url: '', github_url: 'https://nafarrosolutions.com/', technologies: [] });
  assert.equal(d.project.live_url, 'https://nafarrosolutions.com/');
  assert.equal(field(d, 'GitHub', 'Repository link').value, '');
});

test('projects already in the vault are skipped', () => {
  const { drafts, skipped } = planPortfolioImport(
    [{ title: 'Amuse Kenya', live_url: null, github_url: null, technologies: [] }, { title: 'NyatiEx', live_url: null, github_url: null, technologies: [] }],
    ['amuse kenya'],
  );
  assert.deepEqual(drafts.map((d) => d.project.name), ['NyatiEx']);
  assert.equal(skipped, 1);
});
