import sys,re; sys.path.insert(0,'/tmp/claude-0/s/499395239058/scratchpad/tools')
import guard; guard.ALLOW|={'www.tram-way.ma'}
b,t=guard.fetch('https://www.tram-way.ma/fr/horaires/')
for f in re.findall(r'(?is)<form.*?</form>',t): print(re.sub(r'\s+',' ',f)[:1500]); print('---')
print(re.findall(r'(?i)(?:ajaxurl|admin-ajax|action)["\' :=]+[^"\']*["\'][^"\']+',t)[:10]); print(re.findall(r'<script[^>]+src="([^"]+(?:tram|horaire|custom|main|app)[^"]*)"',t)[:12])
