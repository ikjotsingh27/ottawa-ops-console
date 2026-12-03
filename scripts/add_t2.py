"""Merge a French triage/fp batch into site/data.fr.json: python3 scripts/add_t2.py batch.json"""
import json,sys
b=json.load(open('site/data.json')); p='site/data.fr.json'; f=json.load(open(p))
batch=json.load(open(sys.argv[1])); codes={i['code'] for m in b['soc'] for i in m['items']}
for code,v in batch.items():
    assert code in codes,code
    assert set(v)<= {'triage','fp'},code
    en={i['code']:i for m in b['soc'] for i in m['items']}[code]
    # same number of numbered steps
    n=lambda s:len([l for l in s.split('\n') if l.strip()])
    if 'triage' in v: assert n(v['triage'])==n(en['triage']),f'{code} step count'
    f['soc']['findings'].setdefault(code,{}).update(v)
json.dump(f,open(p,'w'),ensure_ascii=False,indent=1); print(len(batch),'merged')
