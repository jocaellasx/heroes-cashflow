import json
r=json.load(open('/tmp/w51/rec/rec51_num.json'))
CS={};CM={}
def c(k,s,m=None): CS[k]=s; CM[k]=m or s
c('act:GRP','+120k excl. TUT: real flow variances +94k, Mon 7 Dec counted twice +80k, FX/unexplained −54k. TUT −210k vs forecast but not reconciled (HSBC balances from the ORDERWISE file with balances as of 14 Dec).',
 'Group cash on Fri 11 Dec 6,331k vs 6,420k forecast for the end of WK50 (−89k); excluding TUT 5,730k vs 5,610k (+120k). TUT is NOT reconciled: the tracker has no TUT HSBC transactions and no HSBC balance on 11 Dec; TUT closing uses the HSBC balances in Olga’s ORDERWISE file with balances as of Mon 14 Dec, i.e. after Friday 11 Dec (528k: business account, FGN EUR/USD/CNY; PayPal 9k GBP left out), plus the tracker Airwallex (72k), 601k in total vs 810k forecast. The two loan bonds due 14 Dec (104k GBP) are already repaid in that file. Only TUT Airwallex lines appear below. Actuals run from the Fri 4 Dec balance through Sat 5 to Fri 11 Dec. The WK50 opening (tracker column "6 Dec") already included Monday 7 Dec bank movements, and the WK50 week forecast included Monday again, so Monday was counted twice: ILT −355k (PO payments, freight, fees), ONC +160k (Amazon 123k + 50k from HTL), BOB +121k and KGP +68k (Amazon), HTL −50k (transfer to ONC), SMO −25k (sales tax, payroll). Excluding TUT that explains +80k; real flow variances add +94k and FX/unexplained −54k. Tracker mapping errors corrected before reconciling (Joanna 14 Dec): (1) Airwallex card releases (68k) had been filed as Amazon/D2C collections while the hold and the capture were both kept as marketing; releases moved back to marketing, so marketing and collections are now net (real); (2) the ONC HSBC EUR transfer of 100k EUR to ONC Airwallex and a 2,982 EUR credit (11 Dec) were filed under HTL; moved to ONC. The 500k GBP HMRC VAT was instructed on Fri 11 Dec from HTL Airwallex (pending, settles Mon 14 Dec) and is not in the 11 Dec balance.')
c('act:GRP:cobros','−834k: TUT −555k (TUT HSBC transactions not in the tracker); ILT −231k (collections 90k vs 321k), SMO −108k, BOB −52k, KGP −16k; ONC +129k.')
c('act:GRP:pos','+510k: TUT +429k (TUT HSBC transactions not in the tracker); ILT +51k (Live POs 344k paid, mostly Mon 7 Dec; Shopify Capital 41k not seen), KGP +38k, SMO +27k, BOB +8k; ONC −43k (FXPC repayment 58k).')
c('act:GRP:mkt','+235k: real card spend well below forecast once card holds are netted against their releases: ONC +93k, KGP +44k, TUT +40k (Airwallex only), SMO +35k, BOB +19k.')
c('act:GRP:opex','+356k: TUT +283k (payroll on HSBC, not in the tracker); HTL +80k (100k timing move not paid); ILT −11k.')
c('act:GRP:tax','+27k: HMRC VAT refund ONC +88k (not forecast); HTL VAT GBP 27.8k paid from HTL Holdco on 11 Dec; SMO US sales tax 28k (7 Dec). The 500k GBP HTL VAT is pending (instructed 11 Dec, settles 14 Dec).')
c('act:GRP:log','+36k: TUT +72k (TUT HSBC transactions not in the tracker); ILT −43k (Mondiale 32k + CRL Express 16k freight, booked as logistics as in the cashflow).')
c('act:GRP:one','+33k: HTL timing move 33k not paid this week.')
c('act:GRP:ic','+62k: TUT +65k (GBP 50k from TUT HSBC to TUT Airwallex; HSBC leg not in the tracker); HTL→ONC 80k USD nets out (ONC +80k, HTL −83k incl. −3k AUD→GBP conversion at tracker rates).')
c('act:HTL','−5k vs forecast: Mon 7 Dec 50k transfer to ONC was in the WK50 opening (+50k); FX −11k (AUD/GBP); unexplained −42k, mostly Heroes Iberia (HIB): its EUR account without bank in the tracker (Qonto) fell 59,121 → 25,644 EUR (−33,477) on 11 Dec with no transaction; HIB Airwallex EUR −3k.')
c('act:HTL:opex','+80k: forecast 100k timing move (Timing tab) not paid; payroll (Deel) and professional fees 36k.')
c('act:HTL:tax','−32k: HMRC VAT GBP 27.8k paid 11 Dec from HTL Holdco, not in the forecast week; 500k GBP VAT pending.')
c('act:HTL:gap','−42k: HIB EUR account (Qonto) −33,477 EUR with no transaction in the tracker; statement needed. HIB Airwallex EUR −3k.')
c('act:ONC','+174k: Mon 7 Dec (Amazon 123k + 50k from HTL) was in the WK50 opening (−160k); flows +347k: collections +129k, PPC 93k below forecast, HMRC VAT refund +88k, 80k from HTL, FXPC repayment −58k.')
c('act:ONC:mkt','+93k: Amazon PPC 35k net (card captures less releases) vs 126k forecast.')
c('act:ONC:tax','+88k: HMRC VAT refund (GBP 67.6k) on 11 Dec, not in the forecast.')
c('act:ONC:pos','−43k: FXPC repayment 58k not forecast; PO balances 43k vs 58k forecast (freight and new PO deposit).')
c('act:KGP','−9k: Amazon 95k received (78k on Mon 7 Dec, already in the WK50 opening, so counted twice: −68k); PPC +44k and POs +38k below forecast.')
c('act:KGP:cobros','−16k: Amazon 95k vs 111k forecast (78k on Mon 7 Dec).')
c('act:BOB','−139k: Amazon payout 119k on Mon 7 Dec was in the WK50 opening (−121k); Amazon 121k vs 170k forecast (−52k); costs +29k.')
c('act:BOB:cobros','−52k: Amazon 121k (119k Mon 7 Dec) vs 170k forecast.')
c('act:SMO','−30k: collections −108k (Babylist, Target and most D2C not received by Fri); costs 70k below forecast; US sales tax 28k (not in the forecast) and payroll 23k paid Mon 7 Dec, already in the WK50 opening (+25k); +11k on the no-bank USD account.')
c('act:SMO:cobros','−108k: 36k received vs 144k forecast; Babylist 61k and Target 23k not received by Fri.')
c('act:ILT','+130k: Live PO payments 355k (mostly Mon 7 Dec) were in the WK50 opening and in the forecast week again (+355k); flows −230k: collections 231k below forecast (90k vs 321k).')
c('act:ILT:cobros','−231k: 90k received (D2C 61k, B2B 29k) vs 321k forecast in the Christmas peak week.')
c('act:ILT:pos','+51k: Live POs balance 344k paid (Mon 7 Dec, Heroes Australia POs and Ocean Star); Shopify Capital repayment 41k not seen.')
c('act:ILT:log','−43k: Mondiale 32k + CRL Express 16k freight (tracker: PO freight & duty).')
c('act:TUT','Not reconciled: the tracker has no TUT HSBC transactions and no HSBC balance on 11 Dec (10 Dec: 1,022k); closing = ORDERWISE HSBC balances as of 14 Dec (Olga’s file, after Fri 11 Dec) 528k + Airwallex 72k = 601k vs 810k forecast. Only Airwallex lines shown.')
c('act:TUT:gap','All TUT HSBC movements since 4 Dec (collections, payroll, loan bonds) are missing from the tracker, so the variance vs forecast (−210k) cannot be explained line by line.')
c('act:ONC:gap','−12k: Airwallex card spend missing from the tracker (5–6 Dec 5.5k, 7–11 Dec 3.6k); rest FX.')
c('act:KGP:gap','−6k: 5–6 Dec Amazon card spend (6.6k) not in the tracker.')
c('act:ILT:gap','+14k: tracker ILT Airwallex USD balance not reduced for the USD 10,016 Attentive card payment of 8 Dec (closing likely 9k overstated); CWB +1.7k AUD with no transactions.')
for e,en in r['entities'].items():
    if f'act:{e}:gap' not in CS and abs(en['gap'][0])>=1: c(f'act:{e}:gap',f"{en['gap'][0]:+.0f}k unexplained: balance change on accounts with no transactions in the tracker.")
c('fc:GRP','WK51 vs WK50 forecast, 13 weeks to 8 Mar: opening −89k (TUT −210k from the 14 Dec ORDERWISE balances, rest +120k); TUT loan bonds 1,204k GBP (4 new loans 185k GBP repaid Feb) and ID facility owed 447k GBP (was 629k); ILT January Live POs 0.77M now picked up (her HAP sheet filtered year 2026), net −0.2M after removing the 0.56M January New POs sized to replace them; new ONC Live POs netted against planned New POs (BOB from April); TUT December sales now in the Open AR instead of the January budget phasing (January about −40k).')
r['cs']=CS;r['cm']=CM
r['kp']={'act':['Cash on 11 Dec 6,331k vs 6,420k forecast (−89k; excl. TUT +120k). No TUT HSBC balance in the tracker: TUT taken from Olga’s ORDERWISE file, balances as of 14 Dec (601k vs 810k forecast). WK50 counted Mon 7 Dec twice (opening and forecast week).',
 'Tracker fixed before reconciling: card releases filed as collections (marketing and Amazon collections both overstated by 68k this week) and the ONC HSBC EUR transfer filed under HTL.',
 'Collections short: ILT −231k, SMO −108k; HTL timing 133k not paid; HTL 500k VAT pending (settles 14 Dec).'],
 'fc':['Base Dec 2027 11,503k vs 10,730k WK50: TUT −0.21M opening, −0.24M new loan bonds, −0.01M CNY loan revaluation, +0.24M lower ID facility owed (Olga’s file of 14 Dec); TUT/BOB/ONC formula fixes (VAT, New POs); ILT D2C Oct–Dec 2027 now on 2027 rows +1.2M (partly bought back as stock cover); new Live POs ONC/BOB netted against planned New POs (KGP in Downside only); SMO D2C Oct–Dec 2027 −0.37M.']}
r['by']='Written by Claude, 14 Dec 2026'
r['review']='Reconciled line by line from the tracker Bank Transactions (5–11 Dec, from the 4 Dec balance), same method as WK50, with known tracker mapping errors corrected (Joanna 14 Dec). Lines are classified as in the cashflow. TUT pending its HSBC data.'
json.dump(r,open('/tmp/w51/rec/recon_2026-12-14.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(json.dumps(r)))
