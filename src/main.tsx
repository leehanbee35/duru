import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { injectBasicCatalogStyles, setMarkdownRenderer } from '@a2ui/web_core/v1_0';
import { renderMarkdown } from '@a2ui/markdown-it';
import { router } from './App';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './styles/app.css';
import './runtime/runtime.css';

// A2UI 기본 카탈로그(Text, Column, Row, Button …)의 스타일과 마크다운 렌더러를 한 번 등록한다.
injectBasicCatalogStyles();
setMarkdownRenderer(renderMarkdown);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
