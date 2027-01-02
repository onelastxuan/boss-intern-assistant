// This helper only selects a city. The caller rechecks the dialog and owns submission.
globalThis.biChooseNCCity=(box,prefs=[])=>{
 const visible=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'
 const list=(root,q)=>[...root.querySelectorAll(q)].filter(visible)
 const norm=x=>String(x||'').normalize('NFKC').replace(/\s/g,'').replace(/市$/,'')
 if(!/意向城市/.test(box.innerText))return ''
 const label=list(box,'label,span,div,p,b,strong').find(e=>/^[*＊]?意向城市[:：]?$/.test(e.innerText.replace(/\s/g,'')))
 let group=label,field
 for(;group&&box.contains(group);group=group.parentElement){
  const inputs=list(group,'input:not([type=hidden]),select,[role=combobox],.el-select,.ant-select,.n-select,[class*="select-trigger"]')
  if(inputs.length){field=inputs.find(e=>e.matches('input,select'))||inputs[0];break}
 }
 if(!field||field.disabled)return '意向城市控件待核对'
 const root=field.closest('.el-select,.ant-select,.n-select,[role=combobox],select')||field
 const native=field.tagName==='SELECT'
 const selected=norm(native?field.selectedOptions[0]?.textContent:field.value||root.querySelector('.ant-select-selection-item,.el-select__selected-item,.n-base-selection-label')?.innerText||root.innerText)
 const choices=prefs.flatMap(x=>String(x).split(/[,，、;；\s/]+/)).map(norm).filter(x=>x&&!/^(全国|不限|100010000)$/.test(x))
 const valid=x=>/^[\u4e00-\u9fa5]{2,12}$/.test(x)&&!(/未选择|请选择|不限|全国|其他|暂无|远程|意向城市|加载|确定|取消|城市列表|无数据|全部/.test(x))
 if(valid(selected)){
  if(choices.length&&!choices.includes(selected))return '已选意向城市与设置不符'
  if(root.dataset.biWanted&&root.dataset.biWanted!==selected)return '意向城市回显不符'
  if(/请选择意向城市/.test(group.innerText))return '等待意向城市校验'
  return ''
 }
 if(root.dataset.biWanted)return '等待意向城市回显'
 const owned=field.getAttribute('aria-controls')||field.getAttribute('aria-owns')||root.getAttribute('aria-controls')
 let menu=owned&&document.getElementById(owned)
 if(!native&&!visible(menu)){
  if(!root.dataset.biOpened){
   root.dataset.biOpened='1'
   const trigger=field.closest('.el-select__wrapper,.el-input,.ant-select-selector,.n-base-selection')||field
   trigger.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))
   trigger.click()
   return '展开意向城市'
  }
  const menus=list(document,'[role=listbox],.el-select-dropdown,.ant-select-dropdown,.n-base-select-menu,.nc-select-dropdown,[class*="select-dropdown"]')
  const inner=menus.filter(m=>!menus.some(k=>m!==k&&m.contains(k)))
  if(inner.length!==1)return '意向城市下拉列表待核对'
  menu=inner[0]
 }
 const opts=(native?[...field.options]:list(menu,'[role=option],li,.el-select-dropdown__item,.ant-select-item-option,.n-base-select-option,[class*="select-option"]'))
  .filter(e=>!e.closest('[disabled],[aria-disabled=true],.disabled,.is-disabled,[class*="option-disabled"]')&&valid(norm(e.textContent)))
 const order=choices.length?choices:['上海','杭州','北京','深圳']
 const option=order.map(city=>opts.find(e=>norm(e.textContent)===city)).find(Boolean)||(!choices.length&&opts[0])
 if(!option)return '意向城市无匹配选项'
 root.dataset.biWanted=norm(option.textContent)
 if(native){field.value=option.value;for(const type of ['input','change'])field.dispatchEvent(new Event(type,{bubbles:true}))}
 else option.click()
 return '等待意向城市回显'
}

