"use client"

import { createContext, useCallback, useContext } from 'react';
import {
    createLocalStorageStore,
    isString,
    isStringArray,
    parseStoredByCrop,
    useIsHydrated,
    useLocalStorageStore,
} from '@/lib/local-storage-store';
import { usePcaData } from '@/context/pca-data-context';

// Genotype IDs belong to one crop, so each crop has its own list and pasted text.
const customListsStore = createLocalStorageStore(
    'pca-custom-list-ids',
    (raw) => parseStoredByCrop(raw, isStringArray),
    JSON.stringify,
);
const inputTextsStore = createLocalStorageStore(
    'pca-custom-list-text',
    (raw) => parseStoredByCrop(raw, isString),
    JSON.stringify,
);

// A shared reference, so an empty list doesn't look like a new value on every render.
const EMPTY_LIST: string[] = [];

interface CustomListContextValue {
    /** The selected crop's genotype IDs. */
    customList: string[];
    setCustomList: (genotypeIDs: string[]) => void;
    /** The text last pasted for the selected crop. */
    inputText: string;
    setInputText: (text: string) => void;
    /** False until the stored list has been read from localStorage. */
    isHydrated: boolean;
}

const CustomListContext = createContext<CustomListContextValue | undefined>(undefined);

export function CustomListProvider({ children }: { children: React.ReactNode }) {
    const { file } = usePcaData();
    const customList = useLocalStorageStore(customListsStore)[file] ?? EMPTY_LIST;
    const inputText = useLocalStorageStore(inputTextsStore)[file] ?? '';
    const isHydrated = useIsHydrated();

    const setCustomList = useCallback((genotypeIDs: string[]) => {
        customListsStore.set({ ...customListsStore.getSnapshot(), [file]: genotypeIDs });
    }, [file]);
    const setInputText = useCallback((text: string) => {
        inputTextsStore.set({ ...inputTextsStore.getSnapshot(), [file]: text });
    }, [file]);

    return <CustomListContext.Provider value={{ customList, setCustomList, inputText, setInputText, isHydrated }}>
        { children }
    </CustomListContext.Provider>
}

export function useCustomList(): CustomListContextValue {
    const ctx = useContext(CustomListContext);
    if (ctx === undefined) {
        throw new Error('useCustomList must be used within a <CustomListProvider>');
      }
      return ctx;
}
