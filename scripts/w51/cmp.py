import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
for k in a:
  A,B=a[k],b[k];wa=A['W'];wb=B['W'];ia={w:i for i,w in enumerate(wa)}
  E=[e for e in B['ent'] if 'eop' in B['ent'][e]]
  print(k,'sumchk',max(abs(round(sum(B['ent'][e]['eop'][j] for e in E)-B['eop'][j])) for j in range(len(wb))))
  mn50=min(A['eop'][1:]);mn51=min(B['eop'])
  print('  low50',round(mn50),wa[A['eop'].index(mn50)],'low51',round(mn51),wb[B['eop'].index(mn51)])
  for j,w in enumerate(wb):
    if j in (0,1,2,6,19,32,54):
      i=ia.get(w);print('  ',w,'g50',round(A['eop'][i]),'g51',round(B['eop'][j]),'d',round(B['eop'][j]-A['eop'][i]))
  i=ia[wb[-1]]
  print('   Dec27',{e:(round(A['ent'][e]['eop'][i]),round(B['ent'][e]['eop'][-1])) for e in E})
  print('   minEnt51',{e:round(min(B['ent'][e]['eop'])) for e in E})
