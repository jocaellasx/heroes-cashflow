# Builds /tmp/audA/page_v189_hooks.html = frozen v189 index.html + ONLY the read-only __cfX hook taken from engine/page_with_hooks.html
# (engine/page_with_hooks.html itself is NOT v189: it also carries the pending Shopify fix).
import os
os.makedirs('/tmp/audA',exist_ok=True)
s=open('/home/user/heroes-cashflow/audit/frozen_v189/index.html').read()
h=open('/home/user/heroes-cashflow/engine/page_with_hooks.html').read()
i=h.index('window.__cfX=');j=h.index('window.__cfTest=',i)
k=s.index('window.__cfTest=')
open('/tmp/audA/page_v189_hooks.html','w').write(s[:k]+h[i:j]+s[k:])
