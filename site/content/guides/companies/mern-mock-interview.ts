import { defineGuide } from '../../../lib/content/schema';

export default defineGuide({
  title: 'MERN Mock Interview',
  description: 'Scenario questions from a full MERN mock interview, with the stronger answer and the first-try mistakes to avoid.',
  /** Asked in the warm-up too; answered in another guide. */
  alsoAsked: [
    'frontend/nextjs/nextjs-server-vs-client-components',
    'backend/backend-scenarios/api-slow-in-production',
    'database/mongodb/db-indexes-composite',
    'backend/redis-queues-realtime/what-do-you-use-redis-for',
    'javascript/promises-async-await/js-promise-combinators',
    'javascript/debounce-throttle/debounce-vs-throttle',
  ],
  questions: [
    // ───────────────────────── Warm-up ─────────────────────────
    {
      id: 'handle-api-timeouts',
      section: 'Warm-up',
      question: 'How do you handle API timeouts?',
      perspective: 'practical',
      difficulty: 'easy',
      frequency: 'high',
      tags: ['javascript', 'api', 'reliability'],
      answer: `A timeout is when a request takes longer than we're willing to wait. I handle it in three steps:

1. **Set a limit.** With \`fetch\` I use an \`AbortController\` and abort after, say, 5 seconds. With Axios I set \`timeout: 5000\`.
2. **Handle the error gracefully.** I catch the \`AbortError\`, show a useful message and clean up the timer in \`finally\`.
3. **Retry carefully.** Only for temporary failures, with **exponential backoff** and a maximum number of attempts, never forever.

On the server I also set timeouts on outgoing calls to third-party APIs and on slow database queries where it's supported, and I monitor slow dependencies.`,
      analogy: `Waiting for a friend at a café. You decide up front you'll wait 15 minutes, then you call them. If there's no answer you try again a bit later, but you don't stand there all day.`,
      quickRevision: [
        '`fetch` + `AbortController` + `setTimeout` → `abort()`',
        'Axios: `{ timeout: 5000 }`',
        'Clear the timer in `finally`',
        'Retry with exponential backoff and a max attempts',
      ],
      deepDive: `\`\`\`js
async function fetchUsers() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch('/api/users', { signal: controller.signal });
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
    return await res.json();
  } catch (err) {
    if (err.name === 'AbortError') console.log('Request timed out');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Modern shortcut
await fetch('/api/users', { signal: AbortSignal.timeout(5000) });
\`\`\``,
      avoid: [
        'Retrying without a limit or a delay',
        'Treating a timeout as a guaranteed failure (the server may still have done the work)',
      ],
      followUps: [
        'Why is retrying a POST after a timeout dangerous?',
        'What is exponential backoff with jitter?',
      ],
    },
    {
      id: 'prevent-unnecessary-api-calls-in-react',
      section: 'Warm-up',
      question: 'How do you prevent multiple unnecessary API calls in React?',
      perspective: 'practical',
      difficulty: 'easy',
      frequency: 'very-high',
      tags: ['react', 'performance', 'api'],
      answer: `A few layers, depending on the cause:

- **Correct \`useEffect\` dependencies.** An effect with no dependency array runs after every render, so I pass the right array (\`[]\` for once on mount).
- **Debounce user input.** For a search box I wait ~500 ms after the user stops typing before calling the API.
- **Cache server data** with TanStack Query: same query key means a shared cache, request deduplication and a \`staleTime\` so data isn't refetched while fresh.
- **Cancel outdated requests** with \`AbortController\` so old responses don't overwrite new ones.
- **Paginate** large lists, and avoid re-renders that re-trigger effects (\`useMemo\` / \`useCallback\` for values used as dependencies).`,
      analogy: `A child asking "are we there yet?" every second. You agree they ask once after a quiet minute (debounce), and you write the answer on a board so everyone can read it (cache) instead of asking again.`,
      quickRevision: [
        'Fix effect dependencies',
        'Debounce input (~500 ms)',
        'TanStack Query: cache + dedupe + `staleTime`',
        'AbortController for outdated requests',
        'Pagination for big lists',
      ],
      followUps: [
        'Why does my effect run twice in development?',
        'What is the difference between `staleTime` and `gcTime`?',
      ],
    },
    {
      id: 'identify-memory-leak-in-nodejs',
      section: 'Warm-up',
      question: 'How do you identify a memory leak in Node.js?',
      perspective: 'debugging',
      difficulty: 'medium',
      frequency: 'high',
      tags: ['nodejs', 'debugging', 'memory'],
      answer: `A memory leak is when the app keeps references to objects it no longer needs, so the garbage collector can't free them. Memory grows until the process slows down or crashes.

**How I find it:**
1. **Watch the trend.** Log \`process.memoryUsage()\` (\`heapUsed\`, \`rss\`) or watch PM2 / APM graphs. If heap keeps climbing under a steady load and never returns to a baseline, it's likely a leak.
2. **Compare heap snapshots.** Run with \`--inspect\`, take a snapshot in Chrome DevTools, apply load, take another, and compare which objects keep growing and what retains them.
3. **Profile** with tools like Clinic.js if needed.

**Usual causes:** global arrays or maps that only grow, unbounded in-memory caches, event listeners never removed, \`setInterval\` never cleared, and unclosed connections. Then I fix the root cause, not just restart the server.`,
      analogy: `A desk where you keep every paper "just in case". Nothing is ever thrown away, and one day there's no room to work. Heap snapshots are photos of the desk an hour apart: whatever pile keeps growing is the leak.`,
      quickRevision: [
        'Leak = references kept → GC can\'t free',
        'Signal: heap grows under steady load, no baseline',
        'Heap snapshots before/after → compare retainers',
        'Causes: globals, unbounded caches, listeners, intervals',
      ],
      deepDive: `\`\`\`js
// ❌ Leak: grows on every request, never freed
const users = [];
app.get('/users', async (req, res) => {
  const data = await User.find();
  users.push(...data);
  res.json(data);
});

// Watch memory
setInterval(() => {
  const m = process.memoryUsage();
  console.log({
    heapUsedMB: (m.heapUsed / 1024 / 1024).toFixed(1),
    rssMB: (m.rss / 1024 / 1024).toFixed(1),
  });
}, 10_000);
\`\`\``,
      followUps: [
        'What is the difference between `heapUsed` and `rss`?',
        'How would you cap an in-memory cache?',
      ],
    },

    // ───────────────────── Performance scenarios ─────────────────────
    {
      id: 'find-user-by-email-is-slow',
      section: 'Performance scenarios',
      question: 'A collection has 1 million users. Searching a user by email takes 3–4 seconds. How do you investigate and optimize it?',
      perspective: 'debugging',
      difficulty: 'easy',
      frequency: 'very-high',
      tags: ['mongodb', 'indexing', 'performance'],
      answer: `First I'd check **why** it's slow instead of guessing. I'd run the query with \`explain("executionStats")\`.

If it shows a **COLLSCAN**, MongoDB is reading documents one by one through the whole collection. Since we search by email often, I'd add an index on \`email\`, and make it **unique** if emails must be unique and the existing data allows it:

\`userSchema.index({ email: 1 }, { unique: true })\`

Then I'd run \`explain\` again to confirm it's now an **IXSCAN** with far fewer documents examined, and re-test the API response time to prove the improvement. I'd also return only needed fields with \`.select()\` and \`.lean()\`.`,
      analogy: `Finding a name in a phone book that isn't sorted means reading every page. An index is the alphabetical tabs on the side, so you jump straight to "R".`,
      quickRevision: [
        '`explain("executionStats")` first',
        'COLLSCAN = full scan; IXSCAN = uses index',
        '`{ email: 1 }`, unique if the data allows',
        'Re-run explain + re-measure the API',
      ],
      avoid: [
        'Only "I\'ll add an index on email" with no diagnosis or verification',
      ],
      followUps: [
        'What does an index cost you?',
        'When would a compound index be better?',
        'What does `totalDocsExamined` vs `nReturned` tell you?',
      ],
    },
    {
      id: 'ten-thousand-concurrent-requests',
      section: 'Performance scenarios',
      question: 'Your Node.js API receives 10,000 requests at the same time and the server becomes very slow. How do you handle it?',
      perspective: 'scenario',
      difficulty: 'medium',
      frequency: 'high',
      tags: ['nodejs', 'scaling', 'performance'],
      answer: `First I'd **find the bottleneck**: CPU and memory, event loop delay, API response times, and whether the database, the Node process or the network is the limit.

Then I'd fix what I find:
- **Database:** check slow MongoDB queries and indexes, and **paginate** so each request returns less data.
- **Frontend:** make sure the client isn't firing unnecessary or duplicate calls.
- **Caching:** put frequently requested data in **Redis** to take load off the database.
- **Protection:** **rate limiting** to stop abusive or runaway clients.
- **Connections:** a properly sized **connection pool**.
- **Capacity:** run multiple instances (PM2 cluster, containers) behind a **load balancer** and scale horizontally.

Finally I'd **load test** (k6, Artillery) to prove the system handles the traffic.`,
      analogy: `A restaurant suddenly gets a bus of 100 guests. First see where the jam is (kitchen, waiters, door). Then prep popular dishes in advance (cache), limit how many enter at once (rate limit) and open more counters (scaling).`,
      quickRevision: [
        'Find the bottleneck first: CPU, RAM, event loop, DB, network',
        'Indexes + pagination',
        'Redis for repeated reads',
        'Rate limiting + connection pooling',
        'Load balancer + horizontal scaling',
        'Load test to verify',
      ],
      avoid: [
        'Jumping straight to "I\'ll use Redis" without diagnosing',
        'Forgetting infrastructure: rate limiting, pooling, load balancing, scaling',
      ],
      followUps: [
        'How does the Node.js cluster module help?',
        'What is connection pool exhaustion?',
        'How would you implement rate limiting?',
      ],
    },
    {
      id: 'api-sometimes-slow-after-deploy',
      section: 'Performance scenarios',
      question: 'After deployment the API sometimes responds instantly and sometimes takes 8–10 seconds. How do you investigate?',
      perspective: 'debugging',
      difficulty: 'medium',
      frequency: 'high',
      tags: ['debugging', 'performance', 'observability'],
      answer: `I wouldn't assume it's caching. **Inconsistent** latency has many possible causes, so I'd find where the time goes.

1. **Server:** CPU, memory and **event loop lag**. A synchronous, CPU-heavy task blocks every other request.
2. **Logs and traces:** time each step of the slow requests to see which operation takes the 8 seconds. An APM such as New Relic, Datadog or Sentry Performance shows this per request.
3. **Database:** slow queries, missing indexes, and **connection pool exhaustion**, where requests wait in line for a free connection.
4. **External services:** a third-party API that's sometimes slow, and missing timeouts on it.
5. **Frontend / network:** duplicate calls, large payloads, latency.

Then I'd fix the real cause: optimize the query, add pagination or caching, add timeouts, or add capacity. Then I'd keep monitoring to confirm response times stay consistent.`,
      analogy: `A bus that's sometimes on time and sometimes 10 minutes late. Before changing the route, find out where it gets stuck: traffic, a slow passenger at one stop, or a driver change.`,
      quickRevision: [
        'Sometimes slow ≠ caching problem',
        'Server: CPU, RAM, event loop blocking',
        'DB: slow queries, indexes, pool exhaustion',
        'External APIs: latency, missing timeouts',
        'APM traces → identify → optimize → test → monitor',
      ],
      avoid: [
        '"This sounds like a caching problem" before investigating',
      ],
      followUps: [
        'How do you measure event loop lag?',
        'Why look at p95/p99 rather than the average?',
      ],
    },
    {
      id: 'render-10000-products',
      section: 'Performance scenarios',
      question: 'Your React app becomes slow when rendering a list of 10,000 products. How do you optimize it?',
      perspective: 'scenario',
      difficulty: 'medium',
      frequency: 'very-high',
      tags: ['react', 'performance', 'virtualization'],
      answer: `First, I wouldn't render all 10,000 at once.

- **Pagination or infinite scroll** to fetch products in small batches. This reduces the **data fetched**.
- **Virtualization** with \`react-window\` or TanStack Virtual, so only the rows visible on screen exist in the DOM. This reduces the **elements rendered**.
- **Caching and API optimization:** cache responses and return only the fields the list needs.
- **Avoid unnecessary re-renders:** \`React.memo\` on the product card, \`useMemo\` for expensive filtering and sorting, and \`useCallback\` for handlers passed to memoized children, where profiling shows a benefit.
- **Images:** lazy-load and serve properly sized images.

I'd confirm the improvement with the React Profiler.`,
      analogy: `A shop with 10,000 products doesn't put them all on one table. It brings out a few boxes at a time (pagination), and the window only shows what fits behind the glass (virtualization).`,
      quickRevision: [
        'Pagination → less data fetched',
        'Virtualization → fewer DOM nodes',
        '`React.memo` / `useMemo` / `useCallback` after profiling',
        'Lazy-load images',
      ],
      deepDive: `| Technique | Optimizes |
|---|---|
| Pagination | Amount of data fetched |
| Virtualization | Number of DOM elements rendered |
| Caching | Repeated API requests |
| \`React.memo\` | Component re-rendering |
| \`useMemo\` | Expensive calculations |
| \`useCallback\` | Function references |
| Lazy loading | Loading resources when needed |`,
      avoid: [
        'Listing "caching, pagination, virtualization" without saying what each one improves',
      ],
      followUps: [
        'What is the difference between pagination and virtualization?',
        'When does `React.memo` not help?',
      ],
    },
    {
      id: 'redis-caching-and-invalidation',
      section: 'Performance scenarios',
      question: 'Users keep requesting the same data. How would you implement Redis caching, and how do you handle cache invalidation when data changes?',
      perspective: 'practical',
      difficulty: 'medium',
      frequency: 'very-high',
      tags: ['redis', 'caching', 'mongodb'],
      answer: `First I'd find which endpoints are requested most and which data is safe to cache.

Then I'd use the **cache-aside** pattern:
1. Check Redis for the key.
2. **Hit:** return it directly.
3. **Miss:** read from MongoDB, store it in Redis with a **TTL**, and return it.

For **invalidation**, after a successful write (for example an admin updates a price) I **delete or update the related keys**: the list, the product detail and any category lists that contain it. The TTL is a safety net, so stale data can't live forever.

Indexing and caching solve different problems: indexes make the query fast, and the cache avoids running it at all. So I'd still index the queries for cache misses, and I'd monitor the **hit/miss ratio**.`,
      analogy: `A waiter who memorises today's specials instead of asking the kitchen every time (cache). When the chef changes a dish, the waiter must forget the old version (invalidation), and the list resets every morning anyway (TTL).`,
      quickRevision: [
        'Cache-aside: Redis → miss → Mongo → set with TTL',
        'Invalidate related keys after a successful write',
        'TTL = safety net against stale data',
        'Indexing ≠ caching; do both',
        'Watch hit/miss ratio',
      ],
      deepDive: `\`\`\`js
app.get('/products', async (req, res) => {
  const key = 'products';
  const cached = await redis.get(key);
  if (cached) return res.json(JSON.parse(cached));

  const products = await Product.find().lean();
  await redis.set(key, JSON.stringify(products), 'EX', 300); // 5 min
  res.json(products);
});

app.put('/products/:id', async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
  await redis.del('products', \`product:\${req.params.id}\`);
  res.json(product);
});
\`\`\``,
      avoid: [
        'Mixing up indexing and caching as if they were the same fix',
        'Caching without a TTL or any invalidation plan',
      ],
      followUps: [
        'What is a cache stampede and how do you prevent it?',
        'Why delete the key instead of updating it?',
      ],
    },
    {
      id: 'search-input-fires-request-per-keystroke',
      section: 'Performance scenarios',
      question: 'Typing "Laptop" into a search box sends six API requests. How do you optimize it?',
      perspective: 'coding',
      difficulty: 'easy',
      frequency: 'very-high',
      tags: ['react', 'debounce', 'api'],
      answer: `For a search input I'd use **debouncing**, not throttling.

- **Debounce:** wait until the user **stops** typing for ~500 ms, then call the API once.
- **Throttle:** call at most once per interval **while** typing continues. That suits scroll or resize, not search.

In React, I set a \`setTimeout\` inside \`useEffect\` keyed on the search text, and the cleanup clears the previous timer on every keystroke. So "Laptop" sends one request instead of six.

I'd also cancel outdated requests with \`AbortController\` so a slow older response can't overwrite newer results.`,
      analogy: `A lift waits a few seconds after the last person steps in before closing the doors (debounce). It doesn't leave every time someone walks in.`,
      quickRevision: [
        'Search → debounce (wait for pause)',
        'Throttle → max once per interval (scroll/resize)',
        '`setTimeout` in effect, `clearTimeout` in cleanup',
        'AbortController for stale responses',
      ],
      deepDive: `\`\`\`jsx
function Search() {
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!search.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(\`/api/products?search=\${encodeURIComponent(search)}\`, {
        signal: controller.signal,
      });
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  return <input value={search} onChange={(e) => setSearch(e.target.value)} />;
}
\`\`\``,
      avoid: [
        'Choosing throttling for a search box',
      ],
      followUps: [
        'Implement `debounce` from scratch.',
        'How would you write a `useDebounce` hook?',
      ],
    },
    {
      id: 'node-app-crashes-after-hours',
      section: 'Performance scenarios',
      question: 'Your Node.js app crashes after running for 5–6 hours and works again after a restart. How do you investigate and prevent it?',
      perspective: 'debugging',
      difficulty: 'hard',
      frequency: 'high',
      tags: ['nodejs', 'memory', 'debugging', 'pm2'],
      answer: `"Works after restart, dies after hours" points to something that **builds up over time**, most often a **memory leak**. I'd still confirm before assuming.

1. **Read the crash.** PM2 and server logs: is it \`JavaScript heap out of memory\`, an unhandled rejection, or the OS killing the process (OOM killer)?
2. **Monitor the trend.** CPU and RAM over the hours (PM2 monitor, APM, \`process.memoryUsage()\`). Steadily rising heap = leak. Also check open DB connections, file handles and event loop lag.
3. **Find the leak.** Take heap snapshots a while apart under load and compare what keeps growing: unbounded caches or arrays, listeners never removed, intervals never cleared, connections not closed.
4. **Fix the root cause**, then load test for hours to confirm memory stays flat.

**Prevent it from hurting users:** run under **PM2** with auto-restart, plus \`max_memory_restart\` as a safety net, multiple instances so one restart isn't an outage, \`process.on('unhandledRejection')\` logging, Sentry for errors and alerts on memory and restarts.`,
      analogy: `A bathtub with the plug half in: it fills slowly and overflows after hours. Emptying it (restart) helps for a while, but you have to find the leak in the plug.`,
      quickRevision: [
        'Crash after hours + fine after restart → something accumulates (usually memory)',
        'Read logs: heap OOM? unhandled error? OOM killer?',
        'Monitor heap, RSS, connections, handles over time',
        'Heap snapshots → find what grows → fix',
        'PM2 auto-restart + `max_memory_restart` + alerts as a safety net',
      ],
      avoid: [
        'Scheduling restarts as the "fix" without finding the cause',
      ],
      followUps: [
        'What does `max_memory_restart` do in PM2?',
        'How do you take a heap snapshot of a production process safely?',
      ],
    },

    // ─────────────────── Reliability & consistency ───────────────────
    {
      id: 'login-button-clicked-many-times',
      section: 'Reliability & consistency',
      question: 'A user clicks Login several times and multiple login requests reach the backend. How do you prevent this in React and on the server?',
      perspective: 'scenario',
      difficulty: 'easy',
      frequency: 'high',
      tags: ['react', 'api', 'security'],
      answer: `**In React:** keep a \`loading\` state, return early if a request is already in flight, and **disable the button** until it finishes (\`finally\` re-enables it). Because state updates are asynchronous, a \`useRef\` flag gives an extra guard against two very fast clicks.

**On the backend:** never rely on the frontend alone, because anyone can call the API with Postman or a script.
- **Validate** the request.
- **Rate limit** login attempts per IP or account, which also protects against brute force.
- For operations that must happen only once (payments, orders), use **idempotency keys**.

Rate limiting controls **how often** requests arrive. It doesn't guarantee a duplicate is processed only once. That's what idempotency is for.`,
      analogy: `A lift button lights up after the first press. Pressing it ten more times doesn't call ten lifts (disabled state). The building's security desk still limits how many times anyone can try a key card (rate limiting).`,
      quickRevision: [
        'Loading state + disabled button',
        '`useRef` lock for very fast double clicks',
        'Backend: validation + rate limiting',
        'Idempotency for must-happen-once operations',
      ],
      deepDive: `\`\`\`jsx
function Login() {
  const [loading, setLoading] = useState(false);
  const inFlight = useRef(false);

  const handleLogin = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      await loginUser();
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  };

  return (
    <button onClick={handleLogin} disabled={loading}>
      {loading ? 'Logging in…' : 'Login'}
    </button>
  );
}
\`\`\``,
      avoid: [
        'Only "throttling" as the answer: a disabled button with a loading state is simpler and clearer',
        'Forgetting backend protection',
      ],
      followUps: [
        'Throttling vs debouncing: which fits a button?',
        'How would you rate limit login attempts in Express?',
      ],
    },
    {
      id: 'profile-picture-upload-sometimes-fails',
      section: 'Reliability & consistency',
      question: '50,000 users upload profile pictures. Sometimes the upload works and sometimes it fails. How do you investigate and solve it?',
      perspective: 'debugging',
      difficulty: 'medium',
      frequency: 'high',
      tags: ['uploads', 'debugging', 'storage'],
      answer: `First I'd find **exactly where** the failure happens, using logs and error tracking (Sentry) on both frontend and backend. Upload failures are often not latency at all.

I'd walk the whole upload flow:
- **Frontend:** file type and size validation before sending.
- **Server limits:** body size limits in Express, Multer or Nginx (\`client_max_body_size\`). Big photos from phones often hit these.
- **Network:** timeouts and dropped connections on slow mobile networks.
- **Storage:** permissions, quota or errors from S3 or Cloudinary, and concurrent uploads.

I'd store images in **object storage** (S3 or Cloudinary) and keep only the **URL and metadata** in MongoDB. For larger files, the client uploads directly with a presigned URL.

Then I'd test different sizes, formats and network speeds, and keep Sentry alerts on so new failures show up.`,
      analogy: `A parcel that sometimes doesn't arrive. Check each hand-off: was it packed correctly (validation), too big for the van (size limit), lost on the road (network) or refused at the warehouse (storage)?`,
      quickRevision: [
        'Find where it fails: logs + Sentry',
        'Check: validation, body size limits, network, storage',
        'Images in S3/Cloudinary, URL + metadata in Mongo',
        'Test sizes, formats, slow networks',
      ],
      variants: [
        { label: 'Follow-up: why not store images in MongoDB?', answer: `Large image files in MongoDB increase database size, backup time and cost, and every image request then goes through the API. Object storage like S3 or Cloudinary is built for files: cheap, CDN-friendly, and Cloudinary can resize and optimize images. MongoDB only stores the URL and metadata, so the database stays light.` },
      ],
      avoid: [
        'Assuming it\'s an API latency problem without checking validation, limits and storage',
      ],
      followUps: [
        'Why store images in S3 or Cloudinary instead of MongoDB?',
        'How do presigned URLs work?',
      ],
    },
    {
      id: 'two-users-buy-the-last-item',
      section: 'Reliability & consistency',
      question: 'Two users try to buy the last item in stock at exactly the same time. How do you prevent overselling?',
      perspective: 'scenario',
      difficulty: 'medium',
      frequency: 'very-high',
      tags: ['mongodb', 'race-condition', 'concurrency', 'ecommerce'],
      answer: `This is a **race condition**. If I read the stock, check it in Node and then write it back, both users can read \`stock: 1\` and both succeed.

I'd make the check and the update **one atomic operation** in MongoDB:

\`findOneAndUpdate({ _id, stock: { $gt: 0 } }, { $inc: { stock: -1 } }, { new: true })\`

MongoDB guarantees a single-document update is atomic. User A's update takes stock from 1 to 0. User B's filter \`stock > 0\` no longer matches, so they get \`null\` and I return **409 Sold out**.

For a real checkout I'd add a **temporary reservation**: atomically reserve the item, create a reservation with \`expiresAt\` (for example 10 minutes), confirm it when payment succeeds, and release the stock if payment fails or the reservation expires. The **backend enforces** the expiry with a background job, not a frontend timer. Releasing stock is **idempotent**, so it can never be released twice. When several documents change together (stock and order), I'd use a transaction.`,
      analogy: `Two people reaching for the last cake on the shelf. The rule is that the shop assistant hands it over only if it's still there, in one move. The second person is told "sold out" instead of both paying for one cake.`,
      quickRevision: [
        'Read-then-write in app code = race condition',
        'Atomic: filter `stock > 0` + `$inc: -1` in one call',
        'No document returned → 409 sold out',
        'Reservation with `expiresAt`, released by the backend',
        'Idempotent release; transaction for multi-document changes',
      ],
      deepDive: `\`\`\`js
const product = await Product.findOneAndUpdate(
  { _id: productId, stock: { $gt: 0 } },
  { $inc: { stock: -1 } },
  { new: true }
);
if (!product) return res.status(409).json({ message: 'Product is sold out' });

await Reservation.create({
  productId, userId, quantity: 1,
  status: 'reserved',
  expiresAt: new Date(Date.now() + 10 * 60 * 1000),
});
\`\`\`

\`\`\`text
Buy Now → atomically reserve 1 → reservation timer (10 min)
  ├─ payment succeeds → confirm order
  └─ payment fails / expires → release stock (idempotent)
\`\`\``,
      avoid: [
        'Describing a reservation flow without explaining how only one user can reserve the last item',
        'Relying on a frontend timer for expiry',
      ],
      followUps: [
        'What if the payment confirms after the reservation has expired and someone else bought it?',
        'How would you do this in SQL? (`UPDATE … WHERE stock > 0` or `SELECT … FOR UPDATE`)',
      ],
    },
    {
      id: 'payment-succeeds-after-reservation-expires',
      section: 'Reliability & consistency',
      question: 'User A reserves the last item, but the payment gateway takes 15 minutes. The reservation expires at 10 minutes, User B buys it, and then User A\'s payment also succeeds. How do you handle this?',
      perspective: 'design',
      difficulty: 'hard',
      frequency: 'medium',
      tags: ['payments', 'consistency', 'idempotency', 'ecommerce'],
      answer: `The key point: **a timeout does not mean the payment failed.** The gateway may still charge the card after we stop waiting. This is a payment consistency problem, not just latency.

I'd handle it with:
1. **Explicit payment states:** \`pending\` → \`succeeded\` / \`failed\`. On timeout, the payment becomes **pending verification**, not failed.
2. **Don't release stock while payment is uncertain.** Before releasing an expiring reservation, check the payment status with the gateway (status API or webhook). Extend the hold while it's pending.
3. **Webhooks + idempotency:** the gateway's webhook confirms the final result, and processing is idempotent so the same payment is never applied twice.
4. **If it still happens** (stock was already sold), detect it during reconciliation and **automatically refund** User A or offer a backorder. Never silently ship nothing.

This prevents overselling and makes sure money and orders always match.`,
      analogy: `A restaurant holds your table for 10 minutes. If you called to say you're parking, they don't give it away. And if they double-booked by mistake, they apologise and refund instead of pretending nothing happened.`,
      quickRevision: [
        'Timeout ≠ failed payment',
        'States: pending → succeeded / failed',
        'Verify with gateway before releasing stock',
        'Webhook + idempotent processing',
        'Conflict anyway → auto refund / backorder',
      ],
      avoid: [
        'Just "add an API timeout": the payment can still succeed after it',
      ],
      followUps: [
        'How do you verify a webhook really came from the payment gateway?',
        'What is a reconciliation job?',
      ],
    },
    {
      id: 'server-crashes-after-payment-before-order-saved',
      section: 'Reliability & consistency',
      question: 'Your Node.js server crashes while processing an order. The payment succeeded, but the order was never saved in MongoDB. How do you handle it?',
      perspective: 'design',
      difficulty: 'hard',
      frequency: 'high',
      tags: ['payments', 'webhooks', 'queues', 'idempotency'],
      answer: `A backup in Node's memory won't help, because the crash destroys it too. I need **durable** sources of truth and recovery:

1. **Create the order first** in a \`pending_payment\` state *before* sending the user to pay, so there's always a record to update.
2. **Payment gateway webhooks** confirm payment independently of the original request. Gateways like Stripe **retry** webhooks until we return 2xx, so a crash doesn't lose the event.
3. If MongoDB is down, push the event to a **durable queue** (BullMQ or RabbitMQ) and **retry** with backoff until the order is saved.
4. Make processing **idempotent**: use the gateway's payment or event ID as a unique key so retries never create duplicate orders.
5. Run a periodic **reconciliation job** that compares successful payments in the gateway against confirmed orders and fixes or flags anything missing.

So a successful payment is never lost, even with temporary failures.`,
      analogy: `A shop that writes every sale on a receipt roll before ringing it up. If the till crashes, the bank statement and the receipt roll are compared at closing time, and nothing paid for is forgotten.`,
      quickRevision: [
        'In-memory backup dies with the process',
        'Order created as `pending_payment` up front',
        'Webhooks (gateway retries until 2xx)',
        'Durable queue + retry if DB is down',
        'Idempotency key = payment/event ID',
        'Reconciliation job: payments vs orders',
      ],
      deepDive: `| Concept | Purpose |
|---|---|
| Webhooks | Receive payment notifications independently of the request |
| BullMQ / RabbitMQ | Durable job processing and retries |
| Idempotency | Prevent duplicate processing |
| Reconciliation | Find missing or inconsistent orders |
| Retry with backoff | Recover from temporary failures |`,
      avoid: [
        '"Keep a backup and retry later" without saying where it\'s stored durably',
      ],
      followUps: [
        'What is the outbox pattern?',
        'Why must webhook handlers be idempotent?',
      ],
    },
    {
      id: 'retried-post-creates-duplicate-user',
      section: 'Reliability & consistency',
      question: 'The backend creates a user, but the response is lost in the network. The frontend retries and now there are two identical users. How do you prevent this?',
      perspective: 'design',
      difficulty: 'medium',
      frequency: 'high',
      tags: ['idempotency', 'api', 'mongodb'],
      answer: `I'd make the endpoint **idempotent** with an **idempotency key**.

1. The frontend generates a unique key (\`crypto.randomUUID()\`) for each **logical** action and sends it in an \`Idempotency-Key\` header. A retry of the same action **reuses the same key**.
2. The backend checks whether that key was already processed. If it was, it returns the **stored response** instead of creating the user again.
3. A **unique index** on the key makes this safe even when two identical requests arrive at the same time. The second insert fails and returns the first result.

For users specifically, a **unique index on email** is also a natural safety net. But the idempotency key is the general solution for any "retry-safe" POST.`,
      analogy: `A cheque has a number on it. If the bank sees the same cheque number twice, it doesn't pay twice. It says "already paid".`,
      quickRevision: [
        'Client sends `Idempotency-Key` per logical action',
        'Retry = same key; new action = new key',
        'Server: key seen → return stored response',
        'Unique index on the key for concurrency',
        'Plus natural unique constraints (email)',
      ],
      deepDive: `\`\`\`js
// Frontend
const key = crypto.randomUUID();
await axios.post('/api/users', userData, { headers: { 'Idempotency-Key': key } });

// Backend (simplified)
app.post('/users', async (req, res) => {
  const key = req.headers['idempotency-key'];
  const existing = await Idempotency.findOne({ key });
  if (existing) return res.status(existing.statusCode).json(existing.response);

  const user = await User.create(req.body);
  const response = { message: 'User created', user };
  await Idempotency.create({ key, statusCode: 201, response }); // unique index on key
  res.status(201).json(response);
});
\`\`\`

In production the idempotency record and the business write need atomic coordination (a transaction, or insert the key first as "in progress").

| Technique | Purpose |
|---|---|
| Idempotency key | Prevent duplicate processing of the same logical request |
| Unique index | Prevent duplicate values in a field |
| Debouncing | Reduce repeated frontend actions |
| Rate limiting | Control request frequency |`,
      avoid: [
        'Just naming "idempotency" without explaining how it works',
      ],
      followUps: [
        'Which HTTP methods are idempotent by definition?',
        'How long would you keep idempotency records?',
      ],
    },
    {
      id: 'api-takes-30-seconds',
      section: 'Reliability & consistency',
      question: 'An API endpoint takes 30 seconds to process a request and sometimes times out. How would you redesign it?',
      perspective: 'design',
      difficulty: 'medium',
      frequency: 'high',
      tags: ['nodejs', 'queues', 'bullmq', 'redis'],
      answer: `I'd move the heavy work into a **background job** instead of doing it inside the request.

1. The API validates the request, **adds a job** to a queue (**BullMQ** on Redis) and immediately returns **202 Accepted** with a \`jobId\` and status \`processing\`.
2. A separate **worker** process picks up the job and does the heavy work: parsing a 50,000-row Excel file, generating a PDF, sending bulk emails.
3. The job status is stored and updated (\`processing\` → \`completed\` / \`failed\`), with **retries** and failure monitoring.
4. The frontend learns it's done by **polling** \`GET /jobs/:id\` every few seconds, or through a **WebSocket** event pushed by the backend.

The user isn't stuck waiting, requests don't time out, and the API server stays free to handle other requests.

But I wouldn't queue everything. A 200 ms login needs an immediate answer, so it stays a normal request. Queues are for long-running, heavy work, or work that doesn't need an immediate result.`,
      analogy: `A dry cleaner doesn't make you wait at the counter for two hours. They give you a ticket (job ID) and you check back or get a text when it's ready (polling / WebSocket).`,
      quickRevision: [
        'API: enqueue → 202 + `jobId`',
        'Worker processes separately (BullMQ + Redis)',
        'Store status, retries, failure monitoring',
        'Frontend: polling or WebSockets',
        'Quick requests (login) stay synchronous',
      ],
      deepDive: `\`\`\`js
import { Queue, Worker } from 'bullmq';
const connection = { host: 'localhost', port: 6379 };
const fileQueue = new Queue('file-processing', { connection });

app.post('/upload', async (req, res) => {
  const job = await fileQueue.add('process-file', { fileId: req.body.fileId });
  res.status(202).json({ message: 'Processing started', jobId: job.id });
});

new Worker('file-processing', async (job) => {
  // heavy processing here
  return { success: true };
}, { connection });
\`\`\`

| Task | Approach |
|---|---|
| Login, fetch profile, create a post | Normal API |
| Bulk emails, large Excel import, big PDF reports, video processing | Background job |`,
      followUps: [
        'Would you use a queue for a 200 ms login API? Why not?',
        'Polling vs WebSockets for job status?',
        'How do you make jobs safe to retry?',
      ],
    },
    {
      id: 'cors-error-after-deployment',
      section: 'Reliability & consistency',
      question: 'Your MERN app works locally, but after deployment users get a CORS error calling the backend. How do you diagnose and fix it?',
      perspective: 'debugging',
      difficulty: 'easy',
      frequency: 'very-high',
      tags: ['cors', 'express', 'deployment'],
      answer: `CORS is enforced by the **browser**: the backend must say which origins may call it. Locally the origin was \`localhost\`; in production it's the real domain, which often isn't allowed.

1. **Network tab:** read the exact error and check the request's \`Origin\` and the response's \`Access-Control-Allow-Origin\`.
2. **Allowed origins:** make sure the production frontend domain is in the list. Watch for \`www\` vs non-\`www\`, \`http\` vs \`https\` and trailing slashes.
3. **Configure Express** with the \`cors\` middleware: allowed origins, methods and headers.
4. **Preflight:** custom headers (\`Authorization\`) or JSON bodies trigger an \`OPTIONS\` request, and it must succeed.
5. **Cookies:** with \`credentials: true\` the origin must be **explicit** (not \`*\`) and the frontend must send \`withCredentials: true\`.
6. **Nginx:** if it's a reverse proxy, make sure it doesn't strip the headers or add **conflicting duplicate** CORS headers. Configure CORS in one place.

Then retest from the deployed frontend.`,
      analogy: `A guest list at a venue. Locally your name was on it; at the new venue nobody added the production domain to the list, so the bouncer (browser) won't let the response in.`,
      quickRevision: [
        'Enforced by the browser; fixed on the server',
        'Check Origin vs `Access-Control-Allow-Origin` in Network tab',
        'Whitelist exact production domain(s)',
        'Preflight `OPTIONS` must pass',
        'Credentials → explicit origin, not `*`',
        'Configure CORS in Express or Nginx, not both',
      ],
      deepDive: `\`\`\`js
import cors from 'cors';

app.use(cors({
  origin: ['https://myfrontend.com', 'https://www.myfrontend.com'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
}));

// Frontend, when using cookies
axios.get('https://api.example.com/users', { withCredentials: true });
\`\`\``,
      avoid: [
        'Saying Nginx is required to fix CORS: Express can handle it directly',
        'Setting `origin: "*"` together with credentials',
      ],
      followUps: [
        'What triggers a preflight request?',
        'Why does Postman never show CORS errors?',
      ],
    },

    // ───────────────────── Auth & security ─────────────────────
    {
      id: 'jwt-in-localstorage-risks',
      section: 'Auth & security',
      question: 'You store the JWT in localStorage after login. What are the risks, and how would you secure authentication?',
      perspective: 'trade-off',
      difficulty: 'medium',
      frequency: 'very-high',
      tags: ['auth', 'jwt', 'security', 'cookies'],
      answer: `The risk is **XSS**: any malicious script running on the page can read \`localStorage\` and steal the token, then use it from anywhere.

My setup:
- **Short-lived access token** (around 15 minutes) for API requests, kept in memory.
- **Longer-lived refresh token** in an **HttpOnly, Secure, SameSite** cookie. JavaScript can't read it, so XSS can't steal it, and it's only sent over HTTPS.
- When the access token expires, the frontend calls \`/refresh\`, and the cookie is sent automatically to get a new one.
- **Refresh token rotation:** every refresh issues a new refresh token and invalidates the old one, and **revoke** it on logout.
- Because cookies are sent automatically, add **CSRF protection** (SameSite plus a CSRF token where needed).
- The backend always verifies the signature, expiry and claims.

Refresh tokens alone don't make it secure. If the refresh token also sits in localStorage, XSS can still steal it.`,
      analogy: `localStorage is leaving your house key under the doormat: anyone who gets onto the porch (an injected script) can take it. An HttpOnly cookie is a key the door hands over itself, and visitors can't pick it up.`,
      quickRevision: [
        'localStorage + XSS = stolen token',
        'Access token short-lived, in memory',
        'Refresh token in HttpOnly + Secure + SameSite cookie',
        'Rotate refresh tokens, revoke on logout',
        'Cookies → think CSRF',
      ],
      deepDive: `| Concept | Purpose |
|---|---|
| Access token | Authorizes API requests |
| Refresh token | Gets new access tokens |
| HttpOnly | JavaScript can't read the cookie |
| Secure | Cookie only sent over HTTPS |
| SameSite | Controls cross-site cookie sending |
| XSS | Malicious script injection |
| CSRF | Tricks the browser into sending unwanted requests |
| Token rotation | Replaces refresh tokens after each use |`,
      avoid: [
        'Saying refresh tokens fix it while still storing them in localStorage',
      ],
      followUps: [
        'What is the difference between XSS and CSRF?',
        'How does refresh token rotation detect token theft?',
      ],
    },
    {
      id: 'authentication-vs-authorization-mern',
      section: 'Auth & security',
      question: 'What is the difference between authentication and authorization? Give a MERN example.',
      perspective: 'concept',
      difficulty: 'easy',
      frequency: 'very-high',
      tags: ['auth', 'express', 'rbac'],
      answer: `**Authentication** verifies **who you are**: identity. **Authorization** decides **what you're allowed to do**: roles, permissions, and access to specific resources.

In an e-commerce app, when a user logs in, the backend checks their email and password and issues a JWT. That's authentication. After that, authorization decides that an **admin** can manage all products and users, a **seller** can manage only **their own** products, and a **customer** can browse and buy.

In Express I implement this as two middlewares: \`authenticate\` verifies the JWT and sets \`req.user\`, then \`authorize('admin')\` checks the role or permission and returns **403** if it's not allowed. A missing or invalid token gives **401**.`,
      analogy: `At an airport, passport control checks who you are (authentication). Your boarding pass decides which plane and which lounge you can enter (authorization).`,
      quickRevision: [
        'AuthN = who are you (identity)',
        'AuthZ = what can you do (roles, permissions, ownership)',
        '401 = not authenticated; 403 = authenticated but not allowed',
        '`authenticate` → `authorize(...roles)` middleware',
      ],
      deepDive: `\`\`\`js
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Access denied' });
  }
  next();
};

app.delete('/products/:id', authenticate, authorize('admin'), deleteProduct);
\`\`\``,
      avoid: [
        'Reducing authorization to "role" only: it also covers permissions and resource ownership',
      ],
      followUps: [
        'How do you make sure a seller can edit only their own products?',
        'RBAC vs permission-based access control?',
      ],
    },
    {
      id: 'user-edits-role-in-jwt',
      section: 'Auth & security',
      question: 'A customer edits their JWT payload and changes `role` from `customer` to `admin`. How do you stop them gaining admin access?',
      perspective: 'scenario',
      difficulty: 'medium',
      frequency: 'high',
      tags: ['jwt', 'auth', 'security'],
      answer: `A JWT is \`header.payload.signature\`, and the signature is computed over the header and payload with our **secret** (or private key). If anyone changes the payload, the signature **no longer matches**.

So on the backend I always verify with \`jwt.verify(token, secret)\`, never just \`jwt.decode\`. A tampered token fails verification and gets **401**. Only after verification do I trust \`req.user\` and check the role in the authorization middleware (**403** if not admin).

I also pin the expected algorithm, and for sensitive admin actions I can re-check the user's **current role in the database**, because the token's role might be stale.`,
      analogy: `A signed cheque. You can scribble a bigger amount on it, but the bank checks the signature against the original. The change makes the cheque invalid, not bigger.`,
      quickRevision: [
        'JWT = header.payload.signature',
        'Edit payload → signature breaks',
        '`jwt.verify`, never trust `jwt.decode`',
        'Tampered → 401; valid but not admin → 403',
        'Re-check role from DB for sensitive routes',
      ],
      deepDive: `\`\`\`js
import jwt from 'jsonwebtoken';

const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

const isAdmin = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ message: 'Access denied' });

app.delete('/users/:id', authenticate, isAdmin, deleteUser);
\`\`\``,
      avoid: [
        'Answering "verify the refresh token": the fix is verifying the access token\'s signature',
      ],
      followUps: [
        'Is a JWT payload encrypted?',
        'HS256 vs RS256: when would you use each?',
      ],
    },
    {
      id: 'revoke-admin-role-immediately',
      section: 'Auth & security',
      question: 'An admin\'s role is removed in MongoDB, but they still hold a valid JWT with `role: admin`. How do you block admin access immediately, without waiting for it to expire?',
      perspective: 'scenario',
      difficulty: 'hard',
      frequency: 'high',
      tags: ['jwt', 'auth', 'authorization'],
      answer: `Signature verification isn't enough here. The token is genuine and unexpired; it's just **stale**. The role inside it no longer matches reality.

So for sensitive admin routes I **check the current role from the database** (\`User.findById(req.user.userId).select('role')\`) and return **403** if it's no longer admin, whatever the token says.

Other options:
- **Token versioning:** store a \`tokenVersion\` on the user, put it in the JWT and compare on each request. Bump it when permissions change, and every old token becomes invalid.
- **Session revocation:** revoke the user's refresh tokens and sessions so they can't get a new access token.
- **Short access-token lifetime** to limit the window anyway.

So the token proves *who* you are, and the database decides *what you can do right now*.`,
      analogy: `An employee who was demoted still has their old badge. The badge is real, but the door scanner checks the HR system live, so the old badge no longer opens the server room.`,
      quickRevision: [
        'Valid signature ≠ current permission',
        'Sensitive routes: read the role from DB',
        'Token versioning: bump version → old tokens die',
        'Revoke sessions / refresh tokens',
        'Short-lived access tokens limit the window',
      ],
      deepDive: `\`\`\`js
const isAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('role').lean();
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    next();
  } catch {
    res.status(500).json({ message: 'Internal server error' });
  }
};
\`\`\``,
      avoid: [
        'Relying on signature verification alone',
        'Relying on refresh tokens: they don\'t affect the access token already issued',
      ],
      followUps: [
        'Won\'t a DB lookup on every request hurt performance?',
        'How does token versioning work?',
      ],
    },
    {
      id: 'role-check-on-every-request-performance',
      section: 'Auth & security',
      question: 'With 100,000 users, every API request checks the user\'s role in MongoDB. Is that a performance problem, and how do you optimize it without weakening security?',
      perspective: 'trade-off',
      difficulty: 'hard',
      frequency: 'medium',
      tags: ['redis', 'caching', 'auth', 'performance'],
      answer: `Yes. An extra database query on every request adds load and latency at scale. An index on \`_id\` (which exists by default) keeps each lookup fast, but it doesn't remove the query.

The bigger win is **caching permissions in Redis**:
1. On each request, read \`user:role:<id>\` from Redis.
2. **Hit:** use it. **Miss:** read the role from MongoDB and cache it with a short TTL (say 60 seconds).
3. When an admin **changes a role**, update MongoDB and **delete that cache key** immediately, so the next request reads the fresh role.

That keeps revocation immediate, as long as every role change goes through code that invalidates the cache. The TTL is a backstop. For high-security systems I'd **fail closed**: if the permission can't be verified (Redis and MongoDB both unavailable), deny the request.`,
      analogy: `A security guard keeps a printed list of who's allowed in, instead of phoning HR for every person. When HR changes someone's access, they call the guard to cross that name off right away.`,
      quickRevision: [
        'DB lookup per request = load at scale',
        'Cache role in Redis: `user:role:<id>` with short TTL',
        'Role change → update DB + delete cache key',
        'Index helps cache misses; it doesn\'t remove queries',
        'Fail closed if permissions can\'t be verified',
      ],
      deepDive: `\`\`\`js
async function getUserRole(userId) {
  const key = \`user:role:\${userId}\`;
  const cached = await redis.get(key);
  if (cached) return cached;

  const user = await User.findById(userId).select('role').lean();
  if (!user) return null;
  await redis.set(key, user.role, 'EX', 60);
  return user.role;
}

// When an admin changes a role
await User.findByIdAndUpdate(userId, { role: 'customer' });
await redis.del(\`user:role:\${userId}\`);
\`\`\``,
      avoid: [
        'Only "add an index": the real cost is a query on every request',
      ],
      followUps: [
        'What happens if Redis is down?',
        'How would you invalidate when roles change in several services?',
      ],
    },

    // ───────────────────── React data ─────────────────────
    {
      id: 'useeffect-api-called-twice-in-dev',
      section: 'React data',
      question: 'Your `useEffect` calls the API twice when the component loads in development. Why, and how do you fix it?',
      perspective: 'debugging',
      difficulty: 'easy',
      frequency: 'very-high',
      tags: ['react', 'useeffect', 'strictmode'],
      answer: `It's **React StrictMode**. In **development only**, React mounts the component, runs the effect, runs the cleanup and runs the effect again. This deliberately exposes effects that don't clean up after themselves. Production runs the effect once.

I wouldn't disable StrictMode; it's there to catch real bugs. Instead I'd make the effect safe to run twice:
- Return a **cleanup** that **aborts** the request with \`AbortController\`, so the first call is cancelled and its result ignored.
- Better still, use **TanStack Query**, which caches and **deduplicates** the request, so components don't fetch in raw effects at all.`,
      analogy: `A fire drill. The building runs it on purpose to check the exits work. You don't cancel the drills; you make sure everyone knows the way out (cleanup).`,
      quickRevision: [
        'Cause: StrictMode, development only',
        'Mount → effect → cleanup → effect again',
        'Fix: cleanup + AbortController',
        'Or TanStack Query (cache + dedupe)',
        'Don\'t disable StrictMode',
      ],
      deepDive: `\`\`\`jsx
useEffect(() => {
  const controller = new AbortController();

  (async () => {
    try {
      const res = await fetch('/api/users', { signal: controller.signal });
      setUsers(await res.json());
    } catch (err) {
      if (err.name !== 'AbortError') console.error(err);
    }
  })();

  return () => controller.abort();
}, []);
\`\`\``,
      avoid: [
        '"Disable StrictMode": it hides the problem instead of fixing it',
      ],
      followUps: [
        'Does StrictMode double-invoke in production?',
        'What else does StrictMode check?',
      ],
    },
    {
      id: 'share-user-data-between-components',
      section: 'React data',
      question: 'Two components need the same user data and each calls the same API. How do you avoid duplicate requests and share the data?',
      perspective: 'trade-off',
      difficulty: 'easy',
      frequency: 'high',
      tags: ['react', 'tanstack-query', 'state-management'],
      answer: `I'd fetch it once and share it from one place. Which tool depends on the kind of state:

| Tool | Best for |
|---|---|
| Context API | Simple app-wide values: theme, auth status, language |
| Redux Toolkit | Complex **client-side** state shared across the app |
| TanStack Query | **Server data**: fetching, caching, syncing |

Since this is **API data**, I'd choose **TanStack Query**. I'd wrap it in a \`useUser()\` hook with a fixed query key like \`['user']\`. Both the Navbar and the Profile call \`useUser()\`. Query deduplicates the in-flight request, shares the cached result, and refetches in the background when it goes stale. So it's one request, and both components stay in sync.`,
      analogy: `Two people in an office who need today's newspaper. Instead of each buying a copy, one copy goes on the shared table (the query cache), and a fresh one arrives when it's out of date.`,
      quickRevision: [
        'Server data → TanStack Query',
        'Same query key → shared cache + deduped request',
        'Context → simple global values',
        'Redux Toolkit → complex client state',
      ],
      deepDive: `\`\`\`jsx
function useUser() {
  return useQuery({
    queryKey: ['user'],
    queryFn: async () => (await axios.get('/api/user')).data,
    staleTime: 60_000,
  });
}

function Navbar()  { const { data } = useUser(); return <div>{data?.name}</div>; }
function Profile() {
  const { data, isLoading } = useUser();
  if (isLoading) return <p>Loading…</p>;
  return <h2>{data.name}</h2>;
}
\`\`\``,
      avoid: [
        'Listing Context, Redux and TanStack Query without saying when to choose each',
      ],
      followUps: [
        'Why not put server data in Redux?',
        'What is the difference between `staleTime` and `gcTime`?',
      ],
    },
  ],
});
