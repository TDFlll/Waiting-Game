const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../games/helper.html'),'utf8'),ctx=vm.createContext({});
vm.runInContext(html.slice(html.indexOf('  const COUNTER_CALC_OPS'),html.indexOf('  function renderCounterCalculator'))+';this.api={createCounterCalculation,counterCalculationResult,counterCalculationKey,counterCalcRounded,counterCalcText,counterCalcExpression};',ctx);
const {createCounterCalculation:create,counterCalculationResult:result,counterCalculationKey:key,counterCalcRounded:round,counterCalcText:text,counterCalcExpression:expression}=ctx.api;
const input=(calc,keys)=>{for(const k of keys)key(calc,k);return calc};
test('sequential evaluation uses the original value on the left and input order rather than operator precedence',()=>{
 const calc=input(create(10),'+5*2');assert.equal(calc.base,10);assert.equal(result(calc).value,30);assert.equal(expression(calc),'＋5 ×2');input(calc,'/3-12');assert.equal(result(calc).value,-2);assert.equal(result(calc).complete,true);
});
test('Back removes a complete last operation, Del a character, ACC all added operations while preserving the origin',()=>{
 const calc=input(create(10),'+5*12');key(calc,'Del');assert.equal(result(calc).value,15);assert.equal(expression(calc),'＋5 ×1');key(calc,'Back');assert.equal(result(calc).value,15);assert.equal(expression(calc),'＋5');input(calc,'-7');key(calc,'ACC');assert.equal(calc.base,10);assert.equal(calc.steps.length,0);assert.equal(result(calc).value,10);key(calc,'Back');key(calc,'Del');assert.equal(result(calc).value,10);
});
test('initial digits imply addition, operator correction and pending operands are safe',()=>{
 const calc=input(create(8),'12');assert.equal(result(calc).value,20);key(calc,'+');key(calc,'*');assert.equal(result(calc).complete,false);assert.equal(result(calc).value,20);key(calc,'2');assert.equal(result(calc).value,40);key(calc,'Del');assert.equal(result(calc).complete,false);key(calc,'Del');assert.equal(result(calc).value,20);assert.equal(result(calc).complete,true);
});
test('decimal entry is limited to one place and calculations retain precision until one-place confirmation',()=>{
 const calc=input(create(1),'/3*3');assert.equal(round(result(calc).value),1);key(calc,'ACC');input(calc,'+.25');assert.equal(expression(calc),'＋0.2');assert.equal(text(result(calc).value),'1.2');assert.equal(text(2),'2');assert.equal(round(1.25),1.3);assert.equal(round(-1.25),-1.3);assert.equal(text(-.01),'0');
});
test('zero division, non-finite and unsafe results cannot be confirmed and can be corrected',()=>{
 const calc=input(create(12),'/0');assert.match(result(calc).error,/0では/);assert.equal(result(calc).complete,false);key(calc,'Back');assert.equal(result(calc).value,12);assert.equal(result(calc).error,'');input(calc,'*99999999999999');assert.match(result(calc).error,/範囲/);assert.equal(result(create(1e308)).complete,false);
});
test('unrecognized keys cannot execute code or mutate the original value and input stays bounded',()=>{
 const calc=create(-10);for(const k of ['alert(1)','(','=','<script>','Infinity'])key(calc,k);assert.equal(calc.steps.length,0);input(calc,'+'+'9'.repeat(40));assert.ok(calc.steps[0].input.length<=14);assert.equal(calc.base,-10);
});
