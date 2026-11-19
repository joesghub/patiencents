# Week 4 Coding Challenge — Submission

## Links

1. **GitHub repository:** https://github.com/joesghub/patiencents
2. **Hosted Vercel app:** https://patiencents.vercel.app/
3. **Database diagram:** https://github.com/joesghub/patiencents/blob/main/docs/database.md

## Documents

1. Notion document links: N/A
2. Other document links: N/A

## What I Did

I built a demo core mvp of my Patiencents app! It has 4 screens that take the user through the first core experience. Upon signing up, users are asked to confirm their monthly income. This value is used to calculate a daily spending budget. Whatever you don't spend from your daily budget is added to your Patience Pot. A user has Wishlist Items that they plan to purchase when the Patience Pot can cover the cost.

Patiencents is a React Native mobile app built with Expo and React Native Paper. I use Supabase to host my data and auth with row level security. For items that are outside of your current Patience Pot, I look at your last 14 days of confirmed Pot deposits to determine a savings rate and generate a projected Buy Day date!

## What I Learned

I learned that testing is important because features naturally have edge cases that you want to adjust for. Some functions can be built sound initially, but will fail because it was not written in a way to account for the edge cases. For example, I have functions that would fail if a user's daily savings were to be 0 or negative. To account for this, those functions have a floor value so they don't break calculations down the line.

Jest is a testing framework for Javascript code. I'm able to write tests in Jest that help validate my functions before putting them into production. One bug my tests helped me work through was a timezone issue. Originally I was grabbing UTC but one was local and one was actual UTC. Before, I was capturing the date and two adjacent time zones; now I'm capturing just the date.

For per-user data isolation, I use authentication from Supabase to populate my user profile tables and wrote the logic to access data based on the logged in user. Working with a CLI is an ongoing experience. I'm a visual learner, so I have to develop metaphors for the product and the components I'm configuring. I also think working in the CLI is incredibly efficient. I find it similar to keyboard shortcuts in the sense that you navigate simpler and can execute a variety of commands from different programs. Also, imagine downloading these libraries through a web UI and then moving the download to the proper folder?
