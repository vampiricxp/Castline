import { splitRoleplaySegments } from '../utils/format';

interface RichTextProps {
  text: string;
  isChat?: boolean;
  onMentionClick?: (handle: string) => void;
  className?: string;
}

export function RichText({ text, isChat = false, onMentionClick, className = '' }: RichTextProps) {
  const segments = isChat ? splitRoleplaySegments(text) : [{ text, isAction: false }];

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.isAction) {
          return (
            <em key={idx} className="italic opacity-80">
              {seg.text}
            </em>
          );
        }
        // Tokenize @mentions and #hashtags safely
        const tokens = seg.text.split(/([@#][a-zA-Z0-9_]+)/g);
        return (
          <span key={idx}>
            {tokens.map((tok, tIdx) => {
              if (tok.startsWith('@') && tok.length > 1) {
                const handle = tok.slice(1).toLowerCase();
                return (
                  <button
                    key={tIdx}
                    type="button"
                    onClick={(e) => {
                      if (!onMentionClick) return;
                      e.stopPropagation();
                      onMentionClick(handle);
                    }}
                    className={`${
                      isChat
                        ? 'underline underline-offset-2 font-medium'
                        : 'text-blue-600 dark:text-blue-400 hover:underline'
                    } ${onMentionClick ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    {tok}
                  </button>
                );
              }
              if (tok.startsWith('#') && tok.length > 1) {
                return (
                  <span
                    key={tIdx}
                    className={isChat ? 'font-medium underline underline-offset-2' : 'text-blue-600 dark:text-blue-400'}
                  >
                    {tok}
                  </span>
                );
              }
              return <span key={tIdx}>{tok}</span>;
            })}
          </span>
        );
      })}
    </span>
  );
}
