function parts(text: string) {
  return text.split(/(https?:\/\/[^\s]+)/g).filter(Boolean);
}

export function RichText({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap">
      {parts(text).map((part, index) =>
        /^https?:\/\//i.test(part) ? (
          <a key={`${part}-${index}`} href={part} target="_blank" rel="noreferrer" className="break-all text-[#0f6cbd] hover:underline">
            {part}
          </a>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        ),
      )}
    </p>
  );
}
