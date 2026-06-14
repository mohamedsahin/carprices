export function Pager({ page, pages, hrefFor }: { page: number; pages: number; hrefFor: (p: number) => string }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 2);
  return (
    <nav className="pager" aria-label="Pagination">
      {page > 1 && <a href={hrefFor(page - 1)}>← Prev</a>}
      {nums.map((p, i) => (
        <span key={p} style={{ display: "contents" }}>
          {i > 0 && nums[i - 1] !== p - 1 && <span>…</span>}
          {p === page ? <span className="on">{p}</span> : <a href={hrefFor(p)}>{p}</a>}
        </span>
      ))}
      {page < pages && <a href={hrefFor(page + 1)}>Next →</a>}
    </nav>
  );
}
