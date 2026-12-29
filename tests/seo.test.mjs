import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import test from "node:test";

const client = new URL("../dist/client/", import.meta.url);
const read = name => readFile(new URL(name, client), "utf8");
const html = await read("index.html");
const home = "https://kuzelan.org/";

test("built HTML contains the homepage and project without JavaScript", async () => {
  const body = html.split("<body>")[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  assert.equal(body.match(/<h1\b/g)?.length, 1);
  assert.match(body, /<h1>Build systems/);
  assert.match(body, /href="#project"/);
  assert.match(body, /<section [^>]*id="project"/);
  assert.match(body, /<h2 [^>]*>What if you could/);
  assert.match(body, /<p>Developers share code/);
  assert.ok(body.includes('href="https://github.com/kuzelan/kuzelan"'));
  assert.ok(body.includes('src="/assets/stack.jpg"'));
  await access(new URL("assets/stack.jpg", client));
  const font = html.match(/href="\/([^"]+\.woff2)" as="font"/)[1];
  await access(new URL(font, client));
});

test("canonical, crawl instructions and the one-page sitemap agree", async () => {
  assert.equal(html.match(/rel="canonical"/g)?.length, 1);
  assert.ok(html.includes(`rel="canonical" href="${home}"`));
  assert.doesNotMatch(html, /noindex|localhost|127\.0\.0\.1/i);
  const robots = await read("robots.txt");
  assert.match(robots, /^User-agent: \*\s+Allow: \/\s*$/m);
  assert.ok(robots.includes("Sitemap: " + home + "sitemap.xml"));
  const sitemap = await read("sitemap.xml");
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]), [home]);
});

test("structured data and social cards reference the published project and local image", async () => {
  const site = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(site["@type"], "WebSite");
  assert.equal(site.url, home);
  assert.equal(site.about["@type"], "ResearchProject");
  assert.equal(site.about.sameAs, "https://github.com/kuzelan/kuzelan");
  assert.equal(site.image, home + "assets/kuzelan-share.jpg");
  assert.ok(html.includes(`property="og:url" content="${home}"`));
  assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
  for (const tag of ["og:image", "twitter:image"]) {
    assert.ok(html.includes(`"${tag}" content="${site.image}"`));
  }
  const jpg = await readFile(new URL("assets/kuzelan-share.jpg", client));
  assert.equal(jpg.readUInt16BE(0), 0xffd8);
});

test("discovery files describe the same project and evidence as the homepage", async () => {
  assert.match(html, /rel="ard" href="\/.well-known\/ard.json"/);
  assert.match(html, /rel="describedby" href="\/llms.txt"/);
  const guide = await read("llms.txt");
  assert.match(guide, /^# Kuzelan\n/);
  const {entries} = JSON.parse(await read(".well-known/ard.json"));
  const entry = entries.find(e => e.identifier === "urn:air:kuzelan.org:research:overview");
  assert.equal(entry.type, "application/ld+json");
  assert.ok(entry.representativeQueries.length >= 2);
  const {about} = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  for (const field of ["@type","name","url","sameAs","description"]) {
    assert.equal(entry.data[field], about[field]);
  }
  const evidence = [...html.matchAll(/href="(https:\/\/github.com\/kuzelan\/kuzelan\/blob\/main\/docs\/[^"]+)"/g)];
  assert.ok(evidence.length > 0);
  for (const [,url] of evidence) {
    assert.ok(entry.data.subjectOf.some(resource => resource.url === url));
    const raw = url.replace("github.com", "raw.githubusercontent.com").replace("/blob/", "/");
    assert.ok(guide.includes(`](${raw})`));
  }
  const kernel = "https://github.com/kuzelan/kernel#what-has-been-proved";
  assert.ok(html.includes(`href="${kernel}"`));
  assert.ok(entry.data.subjectOf.some(resource => resource.url === kernel));
  assert.ok(guide.includes("](https://raw.githubusercontent.com/kuzelan/kernel/main/README.md)"));
});
