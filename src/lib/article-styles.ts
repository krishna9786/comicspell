// How an article's own HTML looks. The editor, the preview and the live article all
// use this, so writers see what readers will get.
export const ARTICLE_HTML_STYLES = [
  '[&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-white [&_h2]:pt-4',
  '[&_b]:font-bold [&_b]:text-white [&_strong]:font-bold [&_strong]:text-white',
  '[&_i]:italic [&_em]:italic [&_u]:underline [&_a]:text-orange-400 [&_a]:underline',
  '[&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-6 [&_ol]:pl-6 [&_li]:mb-1.5',
  '[&_blockquote]:border-l-4 [&_blockquote]:border-[#b5ff42] [&_blockquote]:pl-4 [&_blockquote]:italic',
  '[&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm',
  '[&_th]:border [&_th]:border-zinc-700 [&_th]:bg-[#1f2912] [&_th]:text-[#b5ff42] [&_th]:px-3 [&_th]:py-2 [&_th]:text-left',
  '[&_td]:border [&_td]:border-zinc-800 [&_td]:px-3 [&_td]:py-2',
  '[&_img]:rounded-xl [&_img]:max-w-full',
  '[&_[data-collage]]:grid [&_[data-collage]]:grid-cols-2 [&_[data-collage]]:gap-3',
].join(' ');
