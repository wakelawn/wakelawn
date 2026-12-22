<p align="center">
  <img src="assets/header.svg" width="100%" alt="Raj Islam · Software developer and application security engineer">
</p>
<p align="center">
  <a href="https://reve-eight.vercel.app/">Website</a>　·　<a href="#projects">Projects</a>　·　<a href="#github-activity">Activity</a>　·　<a href="https://github.com/wakelawn?tab=repositories">Repositories ↗</a>
</p>
<a href="https://reve-eight.vercel.app/"><img src="assets/night.png" width="100%" alt="A midnight coding session in Assam, with a penguin at the desk and a cat asleep by the window"></a>

## About me

I’m **Raj**, a Java full-stack developer from **Jorhat, Assam**. Debugging got me into coding. I still get a kick out of turning a bug that happens “sometimes” into three lines that fail every time.

I build web apps with **Spring Boot**, **React** and **PostgreSQL**. I’m especially interested in what happens between an API request and a database write, including who’s allowed to make that request in the first place.

## Projects

<details>
<summary><strong>V.E.I.L</strong>　·　SQL analysis　<code>Java</code> <code>PostgreSQL</code></summary>

Why would PostgreSQL ignore an index? I built a SQL analyzer that breaks a query into tokens, builds a syntax tree and reads the execution plan so I can compare the SQL with the work the database expects to do.

[Explore V.E.I.L ↗](https://github.com/wakelawn/V.E.I.L)

</details>

<details>
<summary><strong>NEXUS</strong>　·　Desktop task monitor　<code>Rust</code> <code>SQLite</code></summary>

I wanted to check on a long-running task without flipping through terminal tabs. NEXUS monitors tasks I launch or register on Linux and keeps their history on my machine.

[Explore NEXUS ↗](https://github.com/wakelawn/NEXUS) · [Releases](https://github.com/wakelawn/NEXUS/releases)

</details>

<details>
<summary><strong>LSM-Tree</strong>　·　Key-value storage　<code>Java</code> <code>JUnit</code></summary>

I started with a HashMap and a question. What would it take to make a write survive a crash? I’m building a storage engine in stages to learn how persistence and compaction work.

[Explore LSM-Tree ↗](https://github.com/wakelawn/LSM-TREE-java)

</details>

## GitHub activity

<a href="https://github.com/wakelawn?tab=overview"><img src="assets/activity.svg" width="100%" alt="GitHub activity for wakelawn. Open the full contribution calendar."></a>

<details>
<summary>🏆　Trophies and milestones</summary>

<p align="center"><img src="https://github-profile-trophy.vercel.app/?username=wakelawn&amp;theme=tokyonight&amp;no-frame=true&amp;no-bg=true&amp;column=4&amp;row=2" width="85%" alt="GitHub profile trophies for wakelawn"></p>

[Pull requests](https://github.com/pulls?q=is%3Apr+author%3Awakelawn) · [Issues](https://github.com/issues?q=is%3Aissue+author%3Awakelawn)

</details>

## Languages and tools

<p align="center">
  <img src="https://skillicons.dev/icons?i=java,rust,js,ts,spring,react,postgres,docker,linux,git,idea,tailwind&amp;perline=6" width="330" alt="Java, Rust, JavaScript, TypeScript, Spring, React, PostgreSQL, Docker, Linux, Git, IntelliJ IDEA and Tailwind CSS">
</p>

<details>
<summary>My language breakdown</summary>

<img src="assets/languages.svg" width="100%" alt="Language usage by code size, led by TypeScript, JavaScript, HTML and Java">

</details>

<details>
<summary>🐧　A 10-second SQL puzzle</summary>

A task has a NULL status. Will this query return it?

```sql
SELECT id FROM tasks WHERE status <> 'done';
```

<details>
<summary>Reveal the answer</summary>

**No.** The comparison evaluates to unknown. A WHERE clause only keeps rows for which the condition is true. To include tasks with no status in PostgreSQL, use this query.

```sql
SELECT id FROM tasks WHERE status IS DISTINCT FROM 'done';
```

</details>
</details>

<p align="center">
  <a href="#about-me"><img src="assets/orbit.svg" width="100%" alt="Pixel spaceship flying through stars. Back to About me."></a>
  <img src="https://komarev.com/ghpvc/?username=wakelawn&amp;label=Profile+views&amp;color=7651ba&amp;style=flat-square" alt="Profile views">
</p>
