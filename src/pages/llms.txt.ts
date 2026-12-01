import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { hoursConfig, site } from '~/config/site';
import { weeklySummary } from '~/lib/hours';

const SUMMARY =
  'Business phone company in Fort Wayne, Indiana. Sells IP desk, cordless and conference phones, and installs, configures and supports business phone systems, including number porting, network readiness (VLAN and QoS, PoE switching, SIP firewall), fax and alarm line conversion, mobile and desktop apps and end-user training. Run by the team behind 4EOS and SafeHouse DataCenter.';

export const GET: APIRoute = async () => {
  const origin = site.url.replace(/\/$/, '');
  const services = (await getCollection('services')).sort((a, b) => a.data.order - b.data.order);
  const link = (label: string, path: string, note?: string) =>
    `- [${label}](${origin}${path})${note ? `: ${note}` : ''}`;

  const lines = [
    `# ${site.name}`,
    '',
    `> ${SUMMARY}`,
    '',
    '## Key pages',
    link('IP phones', '/products/ip-phones', 'desk phone catalog with specs'),
    link('Phone finder', '/phone-finder', 'recommends a phone by role'),
    link('Phone systems', '/phone-systems', 'services overview'),
    ...services
      .filter((s) => s.id !== 'hosted' || s.data.verified)
      .map((s) => link(s.data.navLabel, `/phone-systems/${s.id}`)),
    link('How it works', '/how-it-works'),
    link('Support', '/support'),
    link('Contact', '/contact'),
    '',
    '## Contact',
  ];
  // Unverified facts are left out. They stay in the VERIFY register until confirmed.
  if (site.phone.verified) lines.push(`- Phone: ${site.phone.value.display}`);
  if (site.address.verified) {
    const a = site.address.value;
    lines.push(`- Address: ${a.street}, ${a.city}, ${a.region} ${a.postalCode}`);
  }
  if (site.hoursVerified) {
    for (const row of weeklySummary(hoursConfig)) lines.push(`- Hours, ${row.label}: ${row.value}`);
  }
  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
