import {test,expect} from 'vitest'
import {spaced,inferRule} from './expression'
test('readable operations and comparisons',()=>{
expect(spaced('[STR]+[RUN.BASE]')).toBe('[STR] + [RUN.BASE]')
expect(spaced('if([HP]<=[HP_MAX]/2,-2,0)')).toBe('if([HP] <= [HP_MAX] / 2, -2, 0)')
expect(spaced('2*-3+min(4,5)')).toBe('2 * -3 + min(4, 5)')
})
test('one input infers defaults, numbers and expressions',()=>{
expect(inferRule('[STR] + [RUN.BASE]','[STR]+[RUN.BASE]')).toBeUndefined()
expect(inferRule('-2.5','[DEX]')?.mode).toBe('Число')
expect(inferRule('12+[DEX]','[DEX]')?.mode).toBe('Формула')
})
