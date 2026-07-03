import * as path from 'path';

export type RuleType = 'extensions' | 'directories' | 'suffixes';

export interface RuleConfig {
    type: RuleType;
    cycle: string[][];
}

export class SwitchRule {
    readonly type: RuleType;
    readonly cycle: string[][];
    readonly valid: boolean;

    constructor(config: RuleConfig) {
        this.type = config.type;
        this.cycle = config.cycle;
        this.valid = this.validate();
    }

    private validate(): boolean {
        if (!['extensions', 'directories', 'suffixes'].includes(this.type)) {
            console.warn(`[BetterSwitch] 未知的规则类型 '${this.type}'，已跳过`);
            return false;
        }
        if (!Array.isArray(this.cycle) || this.cycle.length < 2) {
            console.warn('[BetterSwitch] 规则 cycle 需要至少 2 个槽位，已跳过');
            return false;
        }
        for (let i = 0; i < this.cycle.length; i++) {
            const slot = this.cycle[i];
            if (!Array.isArray(slot) || slot.length === 0) {
                console.warn(`[BetterSwitch] 规则 cycle[${i}] 不是有效的别名列表，已跳过`);
                return false;
            }
            for (const alias of slot) {
                if (typeof alias !== 'string' || !alias) {
                    console.warn(`[BetterSwitch] 规则 cycle[${i}] 包含无效别名，已跳过`);
                    return false;
                }
            }
        }
        return true;
    }

    match(filePath: string): number | null {
        if (!this.valid) { return null; }

        switch (this.type) {
            case 'extensions': return this.matchExtension(filePath);
            case 'directories': return this.matchDirectory(filePath);
            case 'suffixes': return this.matchSuffix(filePath);
        }
    }

    candidates(filePath: string, slotIndex: number): string[] {
        if (!this.valid) { return []; }

        switch (this.type) {
            case 'extensions': return this.candidatesExtension(filePath, slotIndex);
            case 'directories': return this.candidatesDirectory(filePath, slotIndex);
            case 'suffixes': return this.candidatesSuffix(filePath, slotIndex);
        }
    }

    // ── extensions ──

    private matchExtension(filePath: string): number | null {
        const ext = path.extname(filePath).replace(/^\./, '').toLowerCase();
        if (!ext) { return null; }
        for (let i = 0; i < this.cycle.length; i++) {
            if (this.cycle[i].includes(ext)) {
                return i;
            }
        }
        return null;
    }

    private candidatesExtension(filePath: string, slotIndex: number): string[] {
        const base = filePath.slice(0, filePath.length - path.extname(filePath).length);
        const result: string[] = [];
        const numSlots = this.cycle.length;
        for (let offset = 1; offset < numSlots; offset++) {
            const nextSlot = (slotIndex + offset) % numSlots;
            for (const alias of this.cycle[nextSlot]) {
                result.push(base + '.' + alias);
            }
        }
        return result;
    }

    // ── directories ──

    private matchDirectory(filePath: string): number | null {
        const parts = splitPath(filePath);
        // 从右向左查找，排除最后的文件名
        for (let idx = parts.length - 2; idx >= 0; idx--) {
            for (let i = 0; i < this.cycle.length; i++) {
                if (this.cycle[i].includes(parts[idx])) {
                    return i;
                }
            }
        }
        return null;
    }

    private candidatesDirectory(filePath: string, slotIndex: number): string[] {
        const parts = splitPath(filePath);
        // 找到最后一个匹配的目录名位置
        let matchIdx = -1;
        for (let idx = parts.length - 2; idx >= 0; idx--) {
            for (const alias of this.cycle[slotIndex]) {
                if (parts[idx] === alias) {
                    matchIdx = idx;
                    break;
                }
            }
            if (matchIdx >= 0) { break; }
        }

        if (matchIdx < 0) { return []; }

        const result: string[] = [];
        const numSlots = this.cycle.length;
        for (let offset = 1; offset < numSlots; offset++) {
            const nextSlot = (slotIndex + offset) % numSlots;
            const newParts = [...parts];
            newParts[matchIdx] = this.cycle[nextSlot][0];
            result.push(path.join(...newParts));
        }
        return result;
    }

    // ── suffixes ──

    private matchSuffix(filePath: string): number | null {
        const name = getNameWithoutExt(filePath);
        let bestMatch: number | null = null;
        let bestLength = 0;
        for (let i = 0; i < this.cycle.length; i++) {
            for (const alias of this.cycle[i]) {
                if (name.endsWith(alias) && alias.length > bestLength) {
                    bestMatch = i;
                    bestLength = alias.length;
                }
            }
        }
        return bestMatch;
    }

    private candidatesSuffix(filePath: string, slotIndex: number): string[] {
        const dirPath = path.dirname(filePath);
        const name = getNameWithoutExt(filePath);
        const ext = path.extname(filePath);

        let matchedSuffix = '';
        for (const alias of this.cycle[slotIndex]) {
            if (name.endsWith(alias) && alias.length > matchedSuffix.length) {
                matchedSuffix = alias;
            }
        }
        if (!matchedSuffix) { return []; }

        const baseName = name.slice(0, name.length - matchedSuffix.length);
        const result: string[] = [];
        const numSlots = this.cycle.length;
        for (let offset = 1; offset < numSlots; offset++) {
            const nextSlot = (slotIndex + offset) % numSlots;
            for (const alias of this.cycle[nextSlot]) {
                result.push(path.join(dirPath, baseName + alias + ext));
            }
        }
        return result;
    }
}

function splitPath(filePath: string): string[] {
    const normalized = path.normalize(filePath);
    const { root } = path.parse(normalized);
    const relativePart = normalized.slice(root.length);
    const parts = relativePart.split(path.sep).filter(p => p.length > 0);
    if (root) {
        parts.unshift(root);
    }
    return parts;
}

function getNameWithoutExt(filePath: string): string {
    const basename = path.basename(filePath);
    const ext = path.extname(basename);
    return basename.slice(0, basename.length - ext.length);
}
