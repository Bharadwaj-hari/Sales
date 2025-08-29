import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Controller('auth')
export class AuthController {
  // STEP 1: Redirect user to Microsoft login
  @Get('azure')
  @UseGuards(AuthGuard('azure'))
  async azureLogin() {
    // Passport will handle redirect automatically
  }

  // STEP 2: Handle callback after login
@Get('azure/callback')
@UseGuards(AuthGuard('azure'))
async azureCallback(@Req() req, @Res() res) {
  if (!req.user) {
    return res.status(401).json({ message: 'No user returned from Azure' });
  }

  const user = req.user;
  return res.redirect(
    `http://localhost:5173/login/success?user=${encodeURIComponent(
      JSON.stringify(user),
    )}`,
  );
}

}
