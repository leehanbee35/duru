import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { injectBasicCatalogStyles, setMarkdownRenderer } from '@a2ui/web_core/v1_0';
import { renderMarkdown } from '@a2ui/markdown-it';
import { App } from './App';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '../../tokens/tokens.css';
import './runtime/runtime.css';
import './shell.css';

// A2UI 기본 카탈로그(Text · Column · Row · Button …) 스타일과 마크다운 렌더러. 솔루션 미리보기와 같은 호출.
injectBasicCatalogStyles();
setMarkdownRenderer(renderMarkdown);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
