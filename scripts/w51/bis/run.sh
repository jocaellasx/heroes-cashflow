#!/bin/bash
# $1 = name, $2 = python filter expr on item i
cd /tmp/w51; rm -rf bis/$1; cp -r sim51 bis/$1; rm bis/$1/items/*
python3 -c "
import json
for i in json.load(open('s/items51.json')):
  if $2: json.dump(i,open('bis/$1/items/'+i['id']+'.json','w'))"
cd /tmp/stk/sc; NODE_PATH=$(npm root -g) VIEWS=sale LEV='{}' OUT=/tmp/w51/bis/$1.json node /tmp/stk/fix10/aud4_14.js /tmp/w51/bis/$1 p4.html
python3 -c "
import json
a=json.load(open('/tmp/w51/bis/$1.json'))['sale_budget'];E=[e for e in a['ent'] if 'eop' in a['ent'][e]];j=a['W'].index('2027-07-12')
print('$1',round(sum(a['ent'][e]['eop'][j] for e in E)-a['eop'][j],1))"
