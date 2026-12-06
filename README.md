# Codant 官网

Codant 的静态官网和中英文文档。中文是默认语言，英文官网位于 `/en/`，英文文档位于 `/docs/en/`。VitePress 只构建文档，官网使用原有的 Canvas 动画。

## 本地预览

在包含 `package.json` 的网站仓库根目录安装依赖、构建并预览。

```sh
npm ci
npm run build
npm run preview
```

构建产物在 `_site/`。文档事实更新时先对照 Codant 的协议、CLI 帮助、实现和测试，再同步两种语言。 [本地官网](http://127.0.0.1:8098/) · [本地文档](http://127.0.0.1:8098/docs/)

## GitHub Pages 路径

在仓库的 Settings → Pages 中选择 **GitHub Actions**。发布时在 Actions 中运行 **Deploy Codant website**，工作流会安装依赖、构建中英文官网和文档，再上传 `_site/`。路径前缀由 Pages 提供。绑定自定义域名后，再运行一次工作流，将页面和资源路径切换到域名根目录。 [Pages 仓库设置](https://github.com/devnomad-byte/codant-site/settings/pages) · [部署工作流](https://github.com/devnomad-byte/codant-site/actions/workflows/pages.yml)

## 绑定 `codantai.org`

1. 在 GitHub 账号的 Settings → Pages 添加 `codantai.org` 并按页面提示创建 DNS TXT 记录。等待记录生效后回到 GitHub 完成验证。以后保留该 TXT 记录。 [GitHub 自定义域名验证](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages)
2. 在网站仓库的 Settings → Pages 中将 **Custom domain** 保存为 `codantai.org`。 [GitHub Pages 域名配置](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
3. 在 Spaceship 的 Advanced DNS 中将根域 `@` 的停放 A 记录换成下表的四条记录。添加 `www` 记录后，GitHub Pages 会将它重定向到主域。保留已有的其他用途记录。 [Spaceship DNS 记录管理](https://www.spaceship.com/knowledgebase/dns-records-types/) · [GitHub Pages DNS 记录](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site#dns-records-for-your-custom-domain)

   | 类型 | 主机 | 目标 |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `devnomad-byte.github.io` |

4. Pages 页面显示 DNS 检查通过并签发证书后，启用 **Enforce HTTPS**。 [GitHub Pages HTTPS 配置](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)
