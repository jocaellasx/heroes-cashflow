import json,glob
I='/tmp/q11/sim/items/'
ITEMS=[json.load(open(f)) for f in glob.glob(I+'*.json')]
def vis(x,case):
  if x.get('week')!='2026-12-14' or x.get('kind') in('memo','tim'): return False
  if x.get('lever'): return False
  if x.get('gscen')=='flat': return False
  s=x.get('scen','both') or 'both'; h=x.get('hscen')
  sale=case in('base','up')
  if s=='sale' and not sale: return False
  if s=='nosale' and sale: return False
  if h:
    if h=='nodown' and not sale: return False
    if h=='down' and sale: return False
    if h=='up' and case!='up': return False
    if h=='base' and case!='base': return False
    if h in('harvest','bleed'): return False
  nxf=x.get('nxf')
  if nxf=='sale' and sale: return False
  if nxf=='keep' and not sale: return False
  return True
def vis_amz(x,case):  # ONC/KGP/BOB with Nexxus off follow Downside
  return vis(x,'down')

import re
SLT=re.compile(r'slt-bonus',re.I)
def vis_case(x,case):
  """dashboard rule: Base/Upside with Nexxus OFF -> ONC/KGP/BOB items and non-ic, non-lever HTL items follow the Downside (SLT bonus stays on the case)"""
  if case in('base','up'):
    e=x.get('e')
    if e in('ONC','KGP','BOB') or (e=='HTL' and x.get('kind')!='ic' and not x.get('lever') and not SLT.search(x.get('id',''))):
      if x.get('nxf')=='keep': return vis(x,case)
      return vis(x,'down')
  return vis(x,case)
