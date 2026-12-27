'use client';

import { createContext } from 'react';
import type { App } from './app.ts';

/** 서버가 그린 ‘지금’ 화면에서도 같은 자료와 고른 장소를 쓰게 한다. 다른 주소에서는 없다. */
export const AppContext = createContext<App | undefined>(undefined);
