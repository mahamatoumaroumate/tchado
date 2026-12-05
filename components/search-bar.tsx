import { Search } from "lucide-react";

type Props = {
  locale: string;
  defaultValue?: string;
  placeholder: string;
  buttonLabel: string;
  className?: string;
};

/* Plain GET form: no client JS needed. Submits to /{locale}/search?q=... */
export function SearchBar({
  locale,
  defaultValue = "",
  placeholder,
  buttonLabel,
  className = "",
}: Props) {
  return (
    <form
      action={`/${locale}/search`}
      method="get"
      role="search"
      className={`flex items-center gap-2 rounded-2xl border border-gray-200 bg-white p-1 focus-within:border-[#123B46] ${className}`}
    >
      <Search size={18} className="ms-2 shrink-0 text-gray-400 min-[400px]:ms-3" />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        maxLength={80}
        className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-sm outline-none min-[400px]:px-2"
      />
      <button
        type="submit"
        className="shrink-0 rounded-xl bg-[#123B46] px-3.5 py-2.5 text-xs font-bold min-[400px]:px-5 min-[400px]:text-sm text-white transition hover:bg-[#1B5361]"
      >
        {buttonLabel}
      </button>
    </form>
  );
}