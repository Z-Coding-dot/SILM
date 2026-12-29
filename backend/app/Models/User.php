<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Filament\Models\Contracts\FilamentUser;
use Filament\Panel;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'remember_token', 'is_admin', 'phone', 'phone_verified_at'])]
class User extends Authenticatable implements FilamentUser
{
    use SoftDeletes;

    public function getAuthIdentifierForBroadcasting(): string
    {
        return $this->public_id;
    }

    public function profile(): HasOne
    {
        return $this->hasOne(UserProfile::class);
    }

    public function settings(): HasOne
    {
        return $this->hasOne(UserSetting::class);
    }

    public function preferences(): HasOne
    {
        return $this->hasOne(NotificationPreference::class);
    }

    public function blocked(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'blocks', 'user_id', 'target_id');
    }

    public function blockedBy(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'blocks', 'target_id', 'user_id');
    }

    public function scopeVisibleTo(Builder $query, ?User $viewer): Builder
    {
        if (! $viewer) {
            return $query;
        }

        return $query->whereDoesntHave('blocked', fn ($q) => $q->whereKey($viewer))
            ->whereDoesntHave('blockedBy', fn ($q) => $q->whereKey($viewer));
    }

    public function outgoing(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'follows', 'user_id', 'target_id')->withPivot('accepted_at');
    }

    public function following(): BelongsToMany
    {
        return $this->outgoing()->wherePivotNotNull('accepted_at');
    }

    public function incoming(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'follows', 'target_id', 'user_id');
    }

    public function followers(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'follows', 'target_id', 'user_id')->wherePivotNotNull('accepted_at');
    }

    public function canAccessPanel(Panel $panel): bool
    {
        return $this->is_admin && $this->email_verified_at && ! $this->deleted_at;
    }

    /** @use HasFactory<UserFactory> */
    use HasFactory, \Laravel\Sanctum\HasApiTokens, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }
}
