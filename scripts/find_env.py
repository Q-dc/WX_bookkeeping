p = r'D:\my_Files\WX_newyear\unpackage\dist\dev\mp-weixin\common\vendor.js'
t = open(p, encoding='utf-8', errors='ignore').read()
for s in [
	'prpxrzceejdxqadtazko',
	'vajzrsqungphzoyuobzi',
	'wechat-login',
	'supabase.co',
	'FUNCTIONS_URL',
	'VUE_APP_SUPABASE',
]:
	print(s, t.find(s))
i = t.find('supabase.co')
if i >= 0:
	print(t[max(0, i - 100) : i + 140])
else:
	print('no supabase.co')
